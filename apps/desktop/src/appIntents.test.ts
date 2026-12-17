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
