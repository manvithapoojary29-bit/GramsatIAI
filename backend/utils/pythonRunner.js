import { spawn } from 'child_process';
import path from 'path';
import { getRootDir } from './env.js';

/**
 * Runs a Python 3.12 script using `py -3.12` on Windows by default,
 * passing JSON input via stdin and parsing JSON from stdout.
 */
export function runPythonJson(scriptRelativePath, payload = null, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const rootDir = getRootDir();
    const scriptPath = path.join(rootDir, scriptRelativePath);
    const pythonCmd = process.env.PYTHON_COMMAND || 'py';
    const pythonVersionArg = process.env.PYTHON_VERSION_ARG;

    const args = [];
    if (pythonCmd === 'py') {
      args.push(pythonVersionArg || '-3.12');
    } else if (pythonVersionArg) {
      args.push(pythonVersionArg);
    }
    args.push(scriptPath);

    const child = spawn(pythonCmd, args, {
      cwd: rootDir,
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error(`Python script timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`Could not start Python (${pythonCmd}): ${err.message}`));
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      if (code !== 0) {
        let message = stderr.trim() || stdout.trim() || `Exited with code ${code}`;
        try {
          const parsedErr = JSON.parse(stdout);
          if (parsedErr?.error) message = parsedErr.error;
        } catch {
          // keep message
        }
        reject(new Error(message));
        return;
      }

      try {
        resolve(JSON.parse(stdout));
      } catch {
        reject(new Error('Invalid JSON response returned by Python script.'));
      }
    });

    child.stdin.end(payload !== null ? JSON.stringify(payload) : '');
  });
}
