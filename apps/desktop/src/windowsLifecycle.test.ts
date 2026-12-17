import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { expect, it } from 'vitest';

// Run only on a clean Windows runner. A developer's installed Zoff could
// otherwise receive the test's single-instance activation.
it.runIf(process.env.ZOFF_TEST_WINDOWS === '1')(
  'opens from background, restores the minimized window, quits and starts fresh',
  () => {
    expect(process.platform).toBe('win32');
    const result = spawnSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -Name Window -Namespace Zoff -MemberDefinition @'
  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string cls, IntPtr title);
  [DllImport("user32.dll")]
  public static extern uint GetWindowThreadProcessId(IntPtr window, out int pid);
  [DllImport("user32.dll")]
  public static extern bool IsWindowVisible(IntPtr window);
  [DllImport("user32.dll")]
  public static extern bool IsIconic(IntPtr window);
  [StructLayout(LayoutKind.Sequential)]
  public struct Bounds {public int left, top, right, bottom;}
  [DllImport("user32.dll")]
  static extern bool GetClientRect(IntPtr window, out Bounds bounds);
  public static string ContentSize(IntPtr window) {
    Bounds bounds;
    if (!GetClientRect(window, out bounds)) throw new System.InvalidOperationException();
    return (bounds.right - bounds.left) + "x" + (bounds.bottom - bounds.top);
  }
  [DllImport("user32.dll")]
  public static extern bool PostMessage(IntPtr window, uint message, IntPtr wParam, IntPtr lParam);
'@

# The single-instance plugin also owns a window. Only inspect the test
# process's visible Tauri window, never the plugin or a console window.
function Find-ZoffWindow {
  $handle = [IntPtr]::Zero
  $owner = 0
  while (($handle = [Zoff.Window]::FindWindowEx([IntPtr]::Zero, $handle, 'Tauri Window', [IntPtr]::Zero)) -ne [IntPtr]::Zero) {
    [void][Zoff.Window]::GetWindowThreadProcessId($handle, [ref]$owner)
    if ($owner -eq $app.Id -and [Zoff.Window]::IsWindowVisible($handle)) { return $handle }
  }
  return [IntPtr]::Zero
}
function Wait-Zoff($description, [scriptblock]$ready) {
  $deadline = [DateTime]::UtcNow.AddSeconds(15)
  while (-not (& $ready)) {
    if ($app.HasExited) { throw "Zoff exited during $description with code $($app.ExitCode)" }
    if ([DateTime]::UtcNow -gt $deadline) { throw "Timed out waiting for $description" }
    Start-Sleep -Milliseconds 100
  }
}
function Invoke-ZoffShortcut {
  $second = Start-Process $exe -PassThru
  [void]$second.Handle
  if (-not $second.WaitForExit(10000) -or $second.ExitCode -ne 0) { throw 'Shortcut did not hand off' }
}
function Close-Zoff {
  [void][Zoff.Window]::PostMessage((Find-ZoffWindow), 0x0010, [IntPtr]::Zero, [IntPtr]::Zero) # WM_CLOSE
  if (-not $app.WaitForExit(10000) -or $app.ExitCode -ne 0) { throw 'Close left Zoff running' }
}

function Test-ZoffPort {
  [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains 3018
}
$exe = (Resolve-Path '.\zoff-desktop.exe').Path
if (Test-ZoffPort) { throw 'Another app is already using port 3018' }
$app = Start-Process $exe -ArgumentList '--background' -PassThru
[void]$app.Handle
Wait-Zoff 'background startup' { Test-ZoffPort }
if ((Find-ZoffWindow) -ne [IntPtr]::Zero) { throw 'Background startup opened a window' }
Invoke-ZoffShortcut
Wait-Zoff 'first window' { (Find-ZoffWindow) -ne [IntPtr]::Zero }
$main = Find-ZoffWindow
$initialSize = [Zoff.Window]::ContentSize($main)
[void][Zoff.Window]::PostMessage($main, 0x0112, [IntPtr]0xF020, [IntPtr]::Zero) # WM_SYSCOMMAND, SC_MINIMIZE
Wait-Zoff 'minimize' { [Zoff.Window]::IsIconic($main) }
Invoke-ZoffShortcut
Wait-Zoff 'restore' { (Find-ZoffWindow) -eq $main -and -not [Zoff.Window]::IsIconic($main) }
Close-Zoff
$app = Start-Process $exe -PassThru
[void]$app.Handle
Wait-Zoff 'fresh launch' { (Find-ZoffWindow) -ne [IntPtr]::Zero }
$restoredSize = [Zoff.Window]::ContentSize((Find-ZoffWindow))
Close-Zoff
if ($restoredSize -ne $initialSize) { throw "Content size drifted from $initialSize to $restoredSize after reopen" }
Write-Output 'Windows lifecycle passed'
`,
      ],
      {
        cwd: path.resolve(import.meta.dirname, '../src-tauri/target/debug'),
        encoding: 'utf8',
        timeout: 100_000,
      },
    );
    expect(result.error).toBeUndefined();
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('Windows lifecycle passed');
  },
  110_000,
);
