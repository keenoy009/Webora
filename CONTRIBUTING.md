# Contributing to Webora

Thanks for helping out! A few guidelines keep things smooth:

1. Fork the repo and create a branch from `main` (`feat/short-name` or `fix/short-name`).
2. Follow the setup in the [README](README.md#getting-started).
3. Before opening a pull request, make sure these pass:
   ```bash
   cd client && npm run lint && npm run build
   cd ../server && npm run check
   ```
4. Keep pull requests focused, and describe what changed and how you tested it.

Code style is enforced by ESLint in the client and `.editorconfig` everywhere (2 spaces, LF line endings).
Never commit `.env` files or secrets.
