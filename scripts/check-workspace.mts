import { existsSync, globSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { type ESTree, parseSync, Visitor } from 'vite';

interface Manifest {
  name: string;
  exports?: Record<string, unknown>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

const normalize = (path: string) => path.split(sep).join('/');
const owners = globSync(['apps/*/package.json', 'packages/*/package.json']).map(
  (file) => {
    const manifest: Manifest = JSON.parse(readFileSync(file, 'utf8'));
    return { dir: normalize(dirname(file)), manifest };
  },
);
const violations = new Set<string>();
const testFile = /\.(test|spec)\.[cm]?[jt]sx?$|\.browser\.mjs$/;
for (const file of globSync('scripts/**/*')) {
  if (testFile.test(file))
    violations.add(`${file}: keep tests in the owning app or package`);
}

function rendersElement(node: ESTree.Node): boolean {
  if (node.type === 'ParenthesizedExpression')
    return rendersElement(node.expression);
  if (node.type === 'LogicalExpression')
    return rendersElement(node.left) || rendersElement(node.right);
  return node.type === 'JSXElement' || node.type === 'JSXFragment';
}

function passesUndefined(node: ESTree.Node): boolean {
  if (node.type === 'ConditionalExpression')
    return passesUndefined(node.consequent) || passesUndefined(node.alternate);
  if (node.type === 'LogicalExpression') return passesUndefined(node.right);
  if (node.type === 'ParenthesizedExpression' || node.type === 'TSAsExpression')
    return passesUndefined(node.expression);
  return (
    (node.type === 'Identifier' && node.name === 'undefined') ||
    (node.type === 'UnaryExpression' && node.operator === 'void')
  );
}

// Check the known prefix even when the rest of an import is chosen at runtime.
function sourcePrefix(node: ESTree.Node | undefined): string {
  if (!node) return '';
  if (node.type === 'Literal' && typeof node.value === 'string')
    return node.value;
  if (node.type === 'TemplateLiteral')
    return node.quasis[0]?.value.cooked ?? '';
  if (node.type === 'ParenthesizedExpression' || node.type === 'TSAsExpression')
    return sourcePrefix(node.expression);
  if (node.type === 'BinaryExpression' && node.operator === '+') {
    const left = sourcePrefix(node.left);
    if (left) return left + sourcePrefix(node.right);
  }
  return '';
}

const byName = new Map(owners.map((owner) => [owner.manifest.name, owner]));
const apps = owners.filter(({ dir }) => dir.startsWith('apps/'));

for (const { dir, manifest } of owners) {
  const dependencies = {
    ...manifest.dependencies,
    ...manifest.devDependencies,
    ...manifest.optionalDependencies,
    ...manifest.peerDependencies,
  };
  const native = /^apps\/(?:desktop|mobile|tv)$/.test(dir);
  for (const [dependency, version] of Object.entries(dependencies)) {
    const alias = /^(?:workspace|npm):((?:@[^/]+\/)?[\w.-]+)@/.exec(
      version,
    )?.[1];
    const name = alias ?? dependency;
    if (byName.get(name)?.dir.startsWith('apps/'))
      violations.add(
        `${dir}/package.json: applications cannot be dependencies (${name})`,
      );
    if (native && name === '@kasperrt/smolter')
      violations.add(`${dir}/package.json: keep Smolter out of native apps`);
  }

  const files = globSync(
    `${dir}/**/{*.{js,mjs,cjs,jsx,ts,tsx,mts,cts,css,json,html,sh,py,rs,toml,swift,yaml,yml},*Dockerfile}`,
    {
      exclude: [
        'node_modules',
        'dist',
        'build',
        'coverage',
        '.vite',
        '.cache',
        '.vitest',
        '.expo',
        'test-results',
        'android',
        'ios',
        'src-tauri/target',
        'src-tauri/gen',
      ].map((name) => `**/${name}/**`),
    },
  );
  for (const file of files) {
    const path = normalize(file);
    const source = readFileSync(file, 'utf8');
    const report = (message: string) => violations.add(`${path}: ${message}`);
    if (
      testFile.test(path) &&
      (!/\.test\.tsx?$/.test(path) ||
        /from\s+['"]node:test['"]/.test(source) ||
        !/from\s+['"]vitest['"]/.test(source))
    )
      report('use a TypeScript Vitest suite named *.test.ts or *.test.tsx');

    const checkPath = (target: string, imported = false) => {
      const name = normalize(relative('.', target));
      if (name.startsWith(`${dir}/`) || name === dir) return;
      if (name.startsWith('apps/') || (imported && name === 'apps'))
        report(`cannot depend on ${name}. Share code through packages`);
      if (imported && name.startsWith('packages/'))
        report(`use the package export for ${name}`);
    };
    checkPath(realpathSync(file), true);

    // Scripts, fixtures, manifests and container recipes can couple two apps
    // without an import. Public links to a changelog are not filesystem reads.
    for (const app of apps) {
      if (dir === app.dir) continue;
      const name = app.manifest.name;
      if (
        source.includes(app.dir) &&
        new RegExp(`(?:^|[\\s"'=\\x60])/?${app.dir}(?:[/\\s"']|$)`, 'm').test(
          source,
        )
      )
        report(`cannot read or build ${app.dir}`);
      if (
        name.startsWith('@') &&
        source.includes(name) &&
        new RegExp(`${name}(?![\\w-])`).test(source)
      )
        report(`cannot depend on ${name}`);
    }
    for (const [value] of source.matchAll(/(?:\.\.\/)+[\w@./-]+/g)) {
      const target = resolve(dirname(file), value);
      checkPath(target);
    }
    const checkImport = (value: string) => {
      const specifier = value.split(/[?#]/, 1)[0];
      if (!specifier) return;
      if (
        specifier.startsWith('.') ||
        specifier.startsWith('@/') ||
        specifier.startsWith('/')
      ) {
        const base = specifier.startsWith('@/')
          ? resolve(dir, 'src')
          : dirname(file);
        checkPath(resolve(base, specifier.replace(/^@\//, '')), true);
        return;
      }
      if (
        (path.startsWith('apps/mobile/src/') ||
          (path.startsWith('apps/tv/src/') &&
            !path.startsWith('apps/tv/src/tizen/')) ||
          path.startsWith('packages/ui/src/native/')) &&
        specifier.startsWith('@vibes/ui/web')
      )
        report('use native or shared UI in React Native code');
      if (
        /^(?:apps\/(?:platform|admin|desktop|cast)\/src|apps\/tv\/src\/tizen|packages\/ui\/src\/web)\//.test(
          path,
        ) &&
        specifier.startsWith('@vibes/ui/native')
      )
        report('use web or shared UI in DOM code');
      const parts = specifier.split('/');
      const name = parts.slice(0, specifier.startsWith('@') ? 2 : 1).join('/');
      if (
        native &&
        (name === '@kasperrt/smolter' ||
          name === 'virtual:smolter' ||
          specifier === '@vibes/ui/web/smolter')
      )
        report('keep Smolter out of native apps');
      const target = byName.get(name);
      if (!target) return;
      if (target.dir.startsWith('apps/')) {
        if (target.dir !== dir) report(`cannot import app ${specifier}`);
        return;
      }
      if (name !== manifest.name && !(name in dependencies))
        report(`declare ${name} in ${dir}/package.json`);
      const key = `.${specifier.slice(name.length)}`;
      if (!Object.hasOwn(target.manifest.exports ?? {}, key))
        report(`${specifier} is not exported by ${name}`);
    };
    if (path.endsWith('.css')) {
      for (const [, target] of source.matchAll(
        /(?:@(?:import|plugin|config)\s+|url\(\s*)['"]([^'"]+)['"]/g,
      ))
        if (target) checkImport(target);
      for (const [, pattern] of source.matchAll(
        /@source\s+(?:not\s+)?['"]([^'"]+)['"]/g,
      )) {
        if (!pattern) continue;
        const target = resolve(dirname(file), pattern);
        checkPath(target, true);
        if (
          !existsSync(target) &&
          !globSync(pattern, { cwd: dirname(file) }).length
        )
          report(`missing Tailwind source ${pattern}`);
      }
    }
    if (path.endsWith('.html')) {
      for (const [, target] of source.matchAll(
        /\b(?:src|href)=['"](\.\.?\/[^'"]+)['"]/g,
      ))
        if (target) checkImport(target);
    }
    if (!/\.[cm]?[jt]sx?$/.test(path)) continue;
    const { program, comments, errors } = parseSync(path, source);
    if (comments.some(({ value }) => /@ts-(?:ignore|nocheck)\b/.test(value)))
      report('fix the type instead of suppressing the TypeScript check');

    for (const error of errors) report(error.message);
    const checkSource = (node: ESTree.Node | undefined) =>
      checkImport(sourcePrefix(node));
    new Visitor({
      TryStatement() {
        if (path !== 'packages/shared/src/wrap.ts')
          report('use safeWrap or safeWrapAsync for error handling');
      },
      ConditionalExpression(node) {
        if (rendersElement(node.consequent) || rendersElement(node.alternate))
          report('use explicit && branches to render JSX');
      },
      JSXAttribute(node) {
        if (node.value?.type !== 'JSXExpressionContainer') return;
        const { expression } = node.value;
        if (passesUndefined(expression))
          report('omit optional JSX attributes with a conditional spread');
        if (
          node.name.name === 'className' &&
          expression.type === 'TemplateLiteral' &&
          expression.expressions.length
        )
          report('compose class names with classNames');
      },
      ImportDeclaration: (node) => checkSource(node.source),
      ExportNamedDeclaration: (node) => checkSource(node.source ?? undefined),
      ExportAllDeclaration: (node) => checkSource(node.source),
      ImportExpression: (node) => checkSource(node.source),
      TSImportType: (node) => checkSource(node.source),
      TSExternalModuleReference: (node) => checkSource(node.expression),
      NewExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'URL') {
          const target = sourcePrefix(node.arguments[0]);
          if (target.startsWith('.')) checkImport(target);
        }
      },
      CallExpression({ callee, arguments: args }) {
        if (callee.type === 'Identifier' && callee.name === 'require')
          checkSource(args[0]);
        const method =
          callee.type === 'MemberExpression' ? callee.property : callee;
        if (method.type !== 'Identifier') return;
        if (method.name === 'join' || method.name === 'resolve') {
          const [base, ...rest] = args;
          if (
            (base?.type === 'Identifier' && base.name === '__dirname') ||
            (base?.type === 'MemberExpression' &&
              base.object.type === 'MetaProperty' &&
              base.property.type === 'Identifier' &&
              base.property.name === 'dirname')
          ) {
            const parts = rest.map(sourcePrefix);
            if (parts.every(Boolean))
              checkPath(resolve(dirname(file), ...parts));
          }
        }
        if (callee.type !== 'MemberExpression') return;
        const host = callee.object;
        if (host.type === 'MetaProperty' && method.name === 'glob') {
          const pattern = args[0];
          if (pattern?.type === 'ArrayExpression') {
            for (const item of pattern.elements) if (item) checkSource(item);
          } else checkSource(pattern);
        }
        if (
          (method.name === 'resolve' &&
            (host.type === 'MetaProperty' ||
              (host.type === 'Identifier' && host.name === 'require'))) ||
          (host.type === 'Identifier' &&
            host.name === 'vi' &&
            ['mock', 'doMock', 'importActual', 'importMock'].includes(
              method.name,
            ))
        )
          checkSource(args[0]);
      },
    }).visit(program);
  }
}
if (violations.size) {
  console.error([...violations].join('\n'));
  process.exitCode = 1;
} else console.log('Workspace boundaries and conventions are valid.');
