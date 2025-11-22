# Contributing to Lost Keys

Thank you for your interest in contributing to Lost Keys! We welcome contributions from the community.

## Development Setup

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0
- Git

### Getting Started

1. **Fork and clone the repository**
   ```bash
   git clone https://github.com/hilltopventuregroup/lost-keys.git
   cd lost-keys
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build the project**
   ```bash
   npm run build
   ```

4. **Run tests**
   ```bash
   npm test
   npm run test:coverage  # With coverage report
   ```

5. **Run linting and formatting**
   ```bash
   npm run lint
   npm run format
   ```

## Development Workflow

### Branch Naming
- Feature branches: `feature/LK-XX-description` or `feat/description`
- Bug fixes: `fix/description`
- Documentation: `docs/description`

### Code Style
- We use ESLint and Prettier for code quality
- TypeScript strict mode is enabled
- Run `npm run lint:fix` and `npm run format` before committing
- All code must pass type checking with `tsc`

### Testing Requirements
- All new features must include unit tests
- Integration tests for user-facing features
- Maintain minimum 80% code coverage
- Tests must pass before PR approval

Test commands:
```bash
npm test                 # Run all tests
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Generate coverage report
```

### Commit Messages
We follow conventional commits format:
- `feat: Add new feature`
- `fix: Fix bug description`
- `docs: Update documentation`
- `test: Add tests`
- `refactor: Code refactoring`
- `chore: Maintenance tasks`

Example:
```
feat: Add support for Azure Key Vault secrets

- Implement pattern detection for Azure secrets
- Add tests for Azure pattern matching
- Update documentation
```

## Pull Request Process

1. **Create a feature branch** from `main`
   ```bash
   git checkout -b feature/my-feature
   ```

2. **Make your changes** following our code style
   - Write clear, concise code
   - Add tests for new functionality
   - Update documentation as needed

3. **Test thoroughly**
   ```bash
   npm run build
   npm test
   npm run lint
   npm run format:check
   ```

4. **Commit your changes**
   ```bash
   git add .
   git commit -m "feat: Description of changes"
   ```

5. **Push to your fork**
   ```bash
   git push origin feature/my-feature
   ```

6. **Open a Pull Request**
   - Provide a clear description of changes
   - Reference any related issues
   - Ensure all CI checks pass

### PR Requirements
- ✅ All tests passing
- ✅ No linting errors
- ✅ Code coverage maintained or improved
- ✅ Documentation updated
- ✅ Commit messages follow conventions
- ✅ No merge conflicts with main

## Adding New Secret Patterns

To add support for a new secret type:

1. **Create a pattern file** in `src/patterns/[category]/[provider].ts`:
   ```typescript
   import { SecretPattern, PatternCategory } from '../types';

   export const MY_PROVIDER_PATTERNS: SecretPattern[] = [
     {
       name: 'Provider API Key',
       pattern: /provider_[A-Za-z0-9]{32}/,
       category: 'api-keys' as PatternCategory,
       confidence: 90,
       description: 'Provider API Key',
     },
   ];
   ```

2. **Export from category index** in `src/patterns/[category]/index.ts`

3. **Add to main export** in `src/patterns/index.ts`

4. **Write tests** in `tests/patterns/[category]/[provider].test.ts`:
   ```typescript
   describe('Provider Patterns', () => {
     it('should detect Provider API key', () => {
       const content = 'API_KEY=provider_abc123...';
       const results = matchPatterns(content, MY_PROVIDER_PATTERNS);
       expect(results).toHaveLength(1);
       expect(results[0].pattern.name).toBe('Provider API Key');
     });
   });
   ```

5. **Update documentation** in README.md

## Areas Seeking Contributions

We especially welcome contributions in these areas:

### High Priority
- **Additional Secret Patterns**: Support for more cloud providers, services, and APIs
- **Performance Optimizations**: Improve scanning speed for large codebases
- **Documentation**: Examples, tutorials, and use cases
- **Bug Fixes**: See our [issues](https://github.com/hilltopventuregroup/lost-keys/issues)

### Medium Priority
- **IDE Integrations**: VS Code, IntelliJ IDEA plugins
- **CI/CD Integrations**: GitHub Actions, GitLab CI, Jenkins plugins
- **Alternative Output Formats**: JSON, SARIF for tool integration
- **Internationalization**: Support for non-English languages

### Nice to Have
- **Web UI**: Dashboard for viewing scan results
- **Advanced Analytics**: Pattern match statistics and reporting
- **Custom Pattern Support**: User-defined pattern configuration
- **Git History Scanning**: Scan entire repository history

## Code Review Process

1. Maintainers will review your PR within 3-5 business days
2. Address any feedback or requested changes
3. Once approved, a maintainer will merge your PR
4. Your contribution will be included in the next release

## Testing Guidelines

### Unit Tests
- Test individual functions and modules
- Mock external dependencies
- Use descriptive test names
- Group related tests with `describe` blocks

### Integration Tests
- Test complete user workflows
- Use real git repositories (via test helpers)
- Clean up test artifacts
- Test error conditions

### Performance Tests
- Benchmark critical operations
- Set reasonable performance thresholds
- Test with realistic file sizes

## Documentation Standards

- Update README.md for user-facing changes
- Add JSDoc comments for public APIs
- Include code examples where helpful
- Keep documentation clear and concise

## Getting Help

- 💬 [GitHub Discussions](https://github.com/hilltopventuregroup/lost-keys/discussions)
- 🐛 [Report Issues](https://github.com/hilltopventuregroup/lost-keys/issues)
- 📧 Email: [support@hilltopventuregroup.com](mailto:support@hilltopventuregroup.com)

## Code of Conduct

We are committed to providing a welcoming and inclusive environment. Please:
- Be respectful and professional
- Welcome newcomers and help them learn
- Accept constructive criticism gracefully
- Focus on what is best for the community

## License

By contributing to Lost Keys, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to Lost Keys! 🔐
