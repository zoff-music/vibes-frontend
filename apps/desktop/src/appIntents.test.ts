import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it, onTestFinished } from 'vitest';

const generator = path.resolve(import.meta.dirname, '../macos/metadata.py');

// The fields consumed from -emit-const-values-path. Keep compiler paths,
// line numbers and unrelated protocol conformances out of the fixture.
function intent(name: string, parameter?: { label: string; type: string }) {
  const parameters = [];
  let summary: unknown = 'Skip in Zoff';
  if (parameter) {
    parameters.push({
      ...parameter,
      propertyWrappers: [{ type: 'AppIntents.IntentParameter' }],
      value: { arguments: [{ label: 'title', value: 'Choose a track' }] },
    });
    summary = {
      segments: [
        { valueKind: 'RawLiteral', value: 'Add ' },
        { valueKind: 'KeyPath', value: { path: `$${parameter.label}` } },
      ],
    };
  }
  return {
    typeName: `Zoff.${name}`,
    mangledTypeName: `compiled-${name}`,
    conformances: ['AppIntents.AppIntent'],
    properties: [
      ...parameters,
      { label: 'title', value: `Title for ${name}` },
      { label: 'description', value: 'Queue a song' },
      {
        label: 'parameterSummary',
        value: {
          arguments: [
            {
              valueKind: parameter ? 'InterpolatedStringLiteral' : 'RawLiteral',
              value: summary,
            },
          ],
        },
      },
    ],
  };
}

function constants() {
  return [
    intent('SkipInZoff'),
    intent('SearchAndAddInZoff', { label: 'item', type: 'Zoff.ZoffItem' }),
    intent('AddLinkToZoff', { label: 'link', type: 'Foundation.URL' }),
    {
      typeName: 'Zoff.ZoffItem',
      mangledTypeName: 'compiled-item',
      conformances: ['AppIntents.AppEntity'],
      properties: [
        { label: 'defaultQuery', type: 'Zoff.ZoffItemQuery' },
        {
          label: 'typeDisplayRepresentation',
          value: { arguments: [{ value: 'Song or Video' }] },
        },
      ],
    },
    {
      typeName: 'Zoff.ZoffItemQuery',
      mangledTypeName: 'compiled-query',
      conformances: ['AppIntents.EntityStringQuery'],
    },
  ];
}

function generate(input: ReturnType<typeof constants>) {
  const dir = mkdtempSync(path.join(tmpdir(), 'zoff-intents-'));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'Zoff.swiftconstvalues');
  writeFileSync(file, JSON.stringify(input));
  const result = spawnSync('python3', [generator, file, dir], {
    encoding: 'utf8',
  });
  return { dir, result };
}

it('binds the Spotlight actions, link parameter and search query to the compiled Swift types', () => {
  const { dir, result } = generate(constants());
  expect(result.status, result.stderr).toBe(0);
  const catalog: unknown = JSON.parse(
    readFileSync(path.join(dir, 'extract.actionsdata'), 'utf8'),
  );
  expect(catalog).toMatchObject({
    actions: {
      SkipInZoff: { parameters: [], title: { key: 'Title for SkipInZoff' } },
      AddLinkToZoff: {
        parameters: [
          {
            name: 'link',
            valueType: { primitive: { wrapper: { typeIdentifier: 11 } } },
          },
        ],
      },
      SearchAndAddInZoff: {
        mangledTypeName: 'compiled-SearchAndAddInZoff',
        parameters: [
          {
            name: 'item',
            dynamicOptionsSupport: 2,
            title: { key: 'Choose a track' },
          },
        ],
        actionConfiguration: {
          actionSummary: {
            wrapper: {
              summaryString: {
                formatString: `Add \${item}`,
                parameterIdentifiers: ['item'],
              },
            },
          },
        },
      },
    },
    entities: {
      ZoffItem: {
        defaultQueryIdentifier: 'Zoff.ZoffItemQuery',
        mangledTypeName: 'compiled-item',
      },
    },
    queries: {
      ZoffItemQuery: {
        mangledTypeName: 'compiled-query',
        entityType: 'ZoffItem',
      },
    },
  });
  expect(
    JSON.parse(readFileSync(path.join(dir, 'version.json'), 'utf8')),
  ).toMatchObject({ platformFamily: 'macOS' });
});

it('fails the build if an action or its searchable query disappears', () => {
  const missingAction = generate(constants().slice(1));
  expect(missingAction.result.status).not.toBe(0);
  expect(missingAction.result.stderr).toContain(
    'Unexpected set of Zoff App Intents',
  );
  const noSearch = constants().map((item) => ({
    ...item,
    conformances: item.conformances.filter(
      (name) => name !== 'AppIntents.EntityStringQuery',
    ),
  }));
  expect(generate(noSearch).result.stderr).toContain(
    'needs the Zoff search query',
  );
});

// Drive the real Swift query with independent, uncancelled callbacks. The
// probe handles its own --launcher calls, without touching a running room.
it.runIf(process.platform === 'darwin')(
  'launches only the settled Spotlight search and suppresses cleared input',
  () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'zoff-typing-'));
    onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
    const probe = path.join(dir, 'Probe.swift');
    const binary = path.join(dir, 'probe');
    writeFileSync(
      probe,
      `
import AppIntents
import Foundation

@main struct Probe {
    static func main() async throws {
        let args = CommandLine.arguments
        if args.count > 1 {
            guard Array(args.dropFirst()) == ["--launcher", "search", "night train"] else {
                print(#"{"error":"Partial query reached the launcher"}"#)
                return
            }
            print(#"{"items":[{"id":"sample","title":"Test","publisher":"Channel","source":"youtube","duration":"2:00"}]}"#)
            return
        }
        func type(_ prompts: [String]) async throws -> [Int] {
            var requests: [Task<Int, Error>] = []
            for prompt in prompts {
                requests.append(Task { try await ZoffItemQuery().entities(matching: prompt).count })
                try await Task.sleep(nanoseconds: 50_000_000)
            }
            var counts: [Int] = []
            for request in requests { counts.append(try await request.value) }
            return counts
        }
        print(try await type(["nig", "night", "night tra", "night train", "night train"]))
        print(try await type(["delete", "de"]))
    }
}
`,
    );
    const compiled = spawnSync(
      'xcrun',
      [
        'swiftc',
        '-parse-as-library',
        '-module-name',
        'Zoff',
        path.resolve(import.meta.dirname, '../macos/ZoffIntents.swift'),
        probe,
        '-o',
        binary,
      ],
      { encoding: 'utf8' },
    );
    expect(compiled.status, compiled.stderr).toBe(0);
    const result = spawnSync(binary, [], { encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout.trim()).toBe('[0, 0, 0, 0, 1]\n[0, 0]');
  },
  60_000,
);
