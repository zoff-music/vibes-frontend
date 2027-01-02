import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path/posix';

const webApps = ['admin', 'cast', 'platform'];
const nativeApps = ['desktop', 'mobile', 'tv'];
const smolter = '@kasperrt/smolter';
const webRouteSourceDirectories = webApps.map((app) => `apps/${app}/src`);
const nativeSourceDirectories = nativeApps.map((app) => `apps/${app}/src`);
const literalRequestCallPattern =
  /\.[ \t]*(?:delete|get|patch|post|put|roomExists)[ \t]*\([ \t\r\n]*['"]\//;
const requestCapabilityPattern =
  /\buse[A-Z][A-Za-z0-9]*(?:Request|Requests)\s*\(/;
const requestFactoryPattern =
  /\bcreate[A-Z][A-Za-z0-9]*(?:Request|Requests)\s*\(/;
const routeDataModulePattern =
  /\/(?:action|clientAction|clientLoader|loader)\.[cm]?[jt]sx?$/;

function listSourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (['node_modules', 'dist', 'build', '.expo'].includes(entry.name))
      return [];
    if (entry.isDirectory()) return listSourceFiles(path);
    return /\.[cm]?[jt]sx?$/.test(entry.name) ? [path] : [];
  });
}

function hasClientRequestCall(source) {
  if (literalRequestCallPattern.test(source)) return true;

  if (
    /\b(?:getDesktopRelease|getProviders|searchProvider|readRoomSession|getRoomSummaries|executeRoomCommand|recordMeasurement)\s*\(/.test(
      source,
    ) ||
    /\bplausibleClient(?:\.(?:trackPlayback|trackPageview)|\[[^\]]+\])\s*\(/.test(
      source,
    )
  )
    return true;

  const clientNames = new Set(['api', 'adminApi', 'serverApi']);
  const clientDeclarationPattern =
    /\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:createApiClient|getServerApi)\s*\(/g;
  for (const match of source.matchAll(clientDeclarationPattern)) {
    clientNames.add(match[1]);
  }

  const typedClientPattern =
    /\b([A-Za-z_$][\w$]*)\s*:\s*(?:ApiClient|ReturnType<\s*typeof\s+(?:createApiClient|getServerApi)\s*>)/g;
  for (const match of source.matchAll(typedClientPattern)) {
    clientNames.add(match[1]);
  }

  let foundAlias = true;
  while (foundAlias) {
    foundAlias = false;
    const aliasPattern =
      /\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*([A-Za-z_$][\w$]*)\b/g;
    for (const match of source.matchAll(aliasPattern)) {
      if (!clientNames.has(match[2]) || clientNames.has(match[1])) continue;
      clientNames.add(match[1]);
      foundAlias = true;
    }
  }

  return [
    ...source.matchAll(
      /\b([A-Za-z_$][\w$]*)(?:\.v\d+)?\.(?:delete|get|patch|post|put|roomExists)\s*\(/g,
    ),
  ].some((match) => clientNames.has(match[1]));
}

const violations = [];

for (const app of [...webApps, ...nativeApps]) {
  const file = `apps/${app}/package.json`;
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  if (webApps.includes(app) && !manifest.dependencies?.[smolter]) {
    violations.push(`${file}: web apps require Smolter loaders and actions`);
  }
  if (
    nativeApps.includes(app) &&
    (manifest.dependencies?.[smolter] || manifest.devDependencies?.[smolter])
  ) {
    violations.push(`${file}: keep Smolter out of native apps`);
  }
}

function checkTransport(repositoryPath, source) {
  if (
    /\bfetch\s*\(|\bnew\s+EventSource\s*\(|['"]wiretyped(?:\/[^'"]*)?['"]/.test(
      source,
    )
  ) {
    violations.push(`${repositoryPath}: use @vibes/api for HTTP and SSE`);
  }
  if (
    /['"]expo\/fetch['"]/.test(source) &&
    !/^apps\/(mobile|tv)\/src\/lib\/api\.ts$/.test(repositoryPath)
  ) {
    violations.push(
      `${repositoryPath}: inject Expo fetch only when constructing the native API client`,
    );
  }
}

const allowedApiHooks = new Set([
  'useAdminEvents',
  'useRemoteEvents',
  'useRoomEventsV3',
  'useRoomMessages',
]);
const allowedApiHookFiles = new Set(
  [...allowedApiHooks].map(
    (hookName) => `packages/api/src/hooks/${hookName}.ts`,
  ),
);
const apiPackage = JSON.parse(
  readFileSync('packages/api/package.json', 'utf8'),
);
for (const [groupName, dependencyGroup, forbiddenDependencies] of [
  [
    'dependencies',
    apiPackage.dependencies,
    ['@types/react', 'react', 'react-dom'],
  ],
  [
    'peerDependencies',
    apiPackage.peerDependencies,
    ['@types/react', 'react-dom'],
  ],
  ['devDependencies', apiPackage.devDependencies, ['react', 'react-dom']],
]) {
  for (const dependency of forbiddenDependencies) {
    if (!dependencyGroup || !(dependency in dependencyGroup)) continue;
    violations.push(
      `packages/api/package.json: ${dependency} is forbidden in ${groupName}`,
    );
  }
}

for (const file of listSourceFiles('packages/api/src')) {
  const repositoryPath = relative('.', file);
  const source = readFileSync(file, 'utf8');
  const isHookFile = repositoryPath.includes('/hooks/');
  if (isHookFile && !allowedApiHookFiles.has(repositoryPath)) {
    violations.push(
      `${repositoryPath}: only approved SSE hooks may live in @vibes/api`,
    );
  }
  if (/from\s+['"]react(?:\/[^'"]*)?['"]/.test(source) && !isHookFile) {
    violations.push(
      `${repositoryPath}: only @vibes/api SSE hooks may import React`,
    );
  }
  if (/from\s+['"]@vibes\/shared['"]/.test(source)) {
    violations.push(
      `${repositoryPath}: @vibes/api must not import the React-capable @vibes/shared barrel`,
    );
  }
  const hookDeclarationPattern =
    /\b(?:export\s+)?(?:const|function|let|var)\s+(use[A-Z][A-Za-z0-9]*)/g;
  for (const match of source.matchAll(hookDeclarationPattern)) {
    if (isHookFile && allowedApiHooks.has(match[1])) continue;
    violations.push(
      `${repositoryPath}: only SSE hooks may be exported by @vibes/api`,
    );
  }
  if (isHookFile && hasClientRequestCall(source)) {
    violations.push(
      `${repositoryPath}: @vibes/api hooks must never execute REST requests`,
    );
  }
  if (isHookFile && /from\s+['"][^'"]*requests\//.test(source)) {
    violations.push(
      `${repositoryPath}: @vibes/api hooks must not import REST capabilities`,
    );
  }
}

function checkWebRoutes(directory, files) {
  const entries = new Set();
  for (const file of files) {
    if (!file.startsWith(`${directory}/`)) continue;
    const [name, ...parts] = relative(directory, file).split('/');
    if (!parts.length) {
      violations.push(`${file}: put each route in its own flat directory`);
      continue;
    }
    const entry = join(directory, name, 'route.tsx');
    entries.add(entry);
    if (/\/route\.[cm]?[jt]sx?$/.test(file) && file !== entry)
      violations.push(
        `${file}: keep route.tsx directly under a flat route directory`,
      );
    if (
      parts.length === 1 &&
      routeDataModulePattern.test(file) &&
      !file.endsWith('.ts')
    )
      violations.push(`${file}: keep route data modules in .ts files`);
  }
  for (const entry of entries) {
    if (!files.has(entry))
      violations.push(`${entry}: missing route entrypoint`);
  }
}

for (const sourceDirectory of webRouteSourceDirectories) {
  const files = new Set(listSourceFiles(sourceDirectory));
  checkWebRoutes(join(sourceDirectory, 'routes'), files);
  for (const file of files) {
    const repositoryPath = relative('.', file);
    const source = readFileSync(file, 'utf8');
    checkTransport(repositoryPath, source);
    if (
      /\/(?:route|root)\.[cm]?[jt]sx?$/.test(repositoryPath) &&
      /export\s+(?:async\s+)?(?:function|const|let)\s+(?:ErrorBoundary|HydrateFallback|shouldRevalidate|meta|links|loader|clientLoader|action|clientAction)\b/.test(
        source,
      )
    ) {
      violations.push(
        `${repositoryPath}: route hooks and boundaries must live in separate files and be re-exported`,
      );
    }
    if (
      requestCapabilityPattern.test(source) ||
      requestFactoryPattern.test(source)
    ) {
      if (routeDataModulePattern.test(repositoryPath)) continue;
      violations.push(
        `${repositoryPath}: request hooks and endpoint helpers are not allowed outside Smolter route data modules`,
      );
    }
    if (!hasClientRequestCall(source)) continue;
    if (routeDataModulePattern.test(repositoryPath)) continue;
    violations.push(
      `${repositoryPath}: REST calls must run in a loader, clientLoader, action, or clientAction`,
    );
  }
}

for (const sourceDirectory of nativeSourceDirectories) {
  for (const file of listSourceFiles(sourceDirectory)) {
    const repositoryPath = relative('.', file);
    const source = readFileSync(file, 'utf8');
    checkTransport(repositoryPath, source);
    const isRequestModule = repositoryPath.startsWith(
      `${sourceDirectory}/requests/`,
    );
    const isApiConstructionModule =
      /^apps\/(?:(?:mobile|tv)\/src\/lib|tv\/src\/tizen)\/api\.ts$/.test(
        repositoryPath,
      );
    if (
      repositoryPath.includes('/routes/') ||
      source.includes(smolter) ||
      source.includes('virtual:smolter/') ||
      /\buse(?:Fetcher|LoaderData|ActionData|RouteLoaderData|Revalidator)\s*(?:<|\()/.test(
        source,
      )
    ) {
      violations.push(
        `${repositoryPath}: native apps use platform navigation without Smolter or a second route tree`,
      );
    }
    if (
      routeDataModulePattern.test(repositoryPath) ||
      /export\s+(?:async\s+)?(?:function|const|let)\s+(?:loader|action|clientLoader|clientAction)\b/.test(
        source,
      )
    ) {
      violations.push(
        `${repositoryPath}: native requests are not route loaders/actions`,
      );
    }
    if (hasClientRequestCall(source) && !isRequestModule) {
      violations.push(
        `${repositoryPath}: native REST calls must run in typed request functions`,
      );
    }
    if (requestFactoryPattern.test(source) && !isRequestModule) {
      violations.push(
        `${repositoryPath}: native request capabilities must be constructed in request modules`,
      );
    }
    if (
      /\bcreate(?:Api(?:V3)?Client[A-Za-z]*|PlausibleClient)\s*\(/.test(
        source,
      ) &&
      !isApiConstructionModule
    ) {
      violations.push(
        `${repositoryPath}: native API clients must be constructed in the app API module`,
      );
    }
  }
}

for (const directory of ['packages/ui/src', 'packages/shared/src']) {
  for (const file of listSourceFiles(directory)) {
    if (file.includes('.test.')) continue;
    const source = readFileSync(file, 'utf8');
    checkTransport(file, source);
    if (hasClientRequestCall(source) || requestFactoryPattern.test(source))
      violations.push(`${file}: keep REST calls in app data modules`);
  }
}

if (violations.length > 0) {
  console.error(violations.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Frontend API boundaries are valid.');
}
