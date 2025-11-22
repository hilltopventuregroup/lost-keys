#!/usr/bin/env node
/**
 * Lost Keys CLI
 * OSINT API key protection - prevent secret leaks
 *
 * Entry point for the Lost Keys command-line interface.
 */

import { Command } from 'commander';
import { initCommand } from './commands/init';
import { scanCommand } from './commands/scan';
import { whitelistAdd, whitelistRemove, whitelistList, whitelistClear } from './commands/whitelist';

const program = new Command();

program
  .name('lost-keys')
  .description('OSINT API key protection - prevent secret leaks before they cost you thousands')
  .version('0.1.0');

// Init command - Initialize Lost Keys in git repository
program
  .command('init')
  .description(
    'Initialize Lost Keys in your git repository (creates .lost-keys.yml and installs git hooks)'
  )
  .action(async () => {
    const exitCode = await initCommand();
    process.exit(exitCode);
  });

// Scan command - Scan files for secrets
program
  .command('scan')
  .description('Scan files for secrets (AWS keys, GitHub tokens, API keys, etc.)')
  .option('--staged', 'Scan only git staged files (use in pre-commit hooks)')
  .option('--block', 'Exit with error code if high-confidence secrets found (blocks commit)')
  .option('--file <path>', 'Scan specific file (for testing or one-off scans)')
  .action(async (options: { staged?: boolean; block?: boolean; file?: string }) => {
    const exitCode = await scanCommand(options);
    process.exit(exitCode);
  });

// Whitelist command - Manage whitelisted patterns
const whitelist = program
  .command('whitelist')
  .description('Manage whitelisted patterns (handle false positives)');

whitelist
  .command('add <pattern>')
  .description('Add a pattern to the whitelist (supports wildcards: test-*, *-example)')
  .action((pattern: string) => {
    const exitCode = whitelistAdd(pattern);
    process.exit(exitCode);
  });

whitelist
  .command('remove <pattern>')
  .description('Remove a pattern from the whitelist')
  .action((pattern: string) => {
    const exitCode = whitelistRemove(pattern);
    process.exit(exitCode);
  });

whitelist
  .command('list')
  .description('List all whitelisted patterns')
  .action(() => {
    const exitCode = whitelistList();
    process.exit(exitCode);
  });

whitelist
  .command('clear')
  .description('Clear all patterns from the whitelist (requires confirmation)')
  .option('--yes', 'Skip confirmation prompt')
  .action((options: { yes?: boolean }) => {
    const exitCode = whitelistClear(options);
    process.exit(exitCode);
  });

// Parse command line arguments
program.parse(process.argv);

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
