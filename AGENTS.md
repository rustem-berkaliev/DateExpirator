# Repository Guidelines

## Project Structure

`getExp.js` is a standalone Node.js command-line utility and CommonJS module. It parses and formats dates in `DD.MM.YYYY` format and applies intervals written with `y`, `m`, and `d` units. The same file contains the CLI, usage examples, and the exported helpers `addInterval`, `parseDate`, `formatDate`, and `parseInterval`. There are no separate test or asset directories.

## Build, Test, and Development Commands

Run these commands from the repository root. The script uses native JavaScript APIs and needs no dependency installation or build step.

- `node --check getExp.js` checks JavaScript syntax.
- `node getExp.js 01.01.2026 + 1y` exercises addition and prints `01.01.2027`.
- `node getExp.js 01.03.2026 - 1m 15d` exercises subtraction with multiple units and prints `17.01.2026`.

## Coding Style and Naming

Use two-space indentation, single-quoted strings, semicolons, and descriptive camelCase names such as `startDate`. Follow the existing CommonJS export pattern and use JSDoc for helper parameters and return values. Keep CLI prompts and error messages in Russian to match the existing interface. The repository has no configured linter or formatter.

## Testing Guidelines

There is no configured test framework or coverage target. Run the syntax check and exercise the CLI with representative inputs. For date arithmetic changes, check month-end rollover, leap years, and signed intervals. JavaScript's native date setters currently roll `31.01.2026 + 1m` forward to `03.03.2026`. For CLI changes, verify the output format and check that an unsupported operation exits with status 1.

## Commits and Pull Requests

Git history is unavailable in this checkout. Use a short, imperative commit subject that describes the change. In pull requests, summarize any behavior change, include the commands and expected outputs used to verify it, and link the relevant issue when one exists.
