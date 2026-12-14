To release a new version, run this from a clean checkout:

```bash
npm run release -- minor
```

Use `major`, `minor` or `patch`. The script opens a PR that bumps the version and turns on auto-merge. Once CI passes and it merges, the "Publish" workflow publishes that version to the Visual Studio Marketplace and creates a GitHub release. It needs the [GitHub CLI](https://cli.github.com/), signed in.

If publishing fails, fix the problem and run the "Publish" workflow manually. It publishes the version in `package.json` if it doesn't have a tag yet.

If a Marketplace Personal Access Token needs to be configured, follow the instructions here: https://code.visualstudio.com/api/working-with-extensions/publishing-extension#get-a-personal-access-token.
