# Contributing

Thanks for helping. Most useful contributions fall into three groups:

- **Policy wording.** Open a "Policy wording" issue. Say which document, what is wrong, and link to the source (the regulator's guidance, the law). Please describe the problem rather than sending finished text: see below.
- **New questions.** Open an issue first so we can agree how it fits before you write code.
- **Bugs and accessibility problems** in the site itself.

Security problems are different: please report them privately as described in [SECURITY.md](SECURITY.md).

## Getting set up

```sh
npm install
npm run dev
```

See the README for how the code is organised and how to add a question.

## Good first contributions

- Read one generated policy as if you were the business owner and suggest plainer wording.
- Accessibility fixes: keyboard use, screen readers, colour contrast in light and dark mode.

Issues labelled `good first issue` are a good place to start.

## Policy text: issues only for now

We are not accepting pull requests that change the policy text in `src/content/` at the moment, because we still need to settle how contributed wording would be licensed. Pull requests for the code are welcome as before.

When an issue leads to a wording change, the maintainer checks the source, writes the text and ships it with the next `TEMPLATE_VERSION` (format `YYYY.MM.N`). Every document records the template version it was built from, and people only get new wording when they download a new set.

## Before you open a pull request

1. `npm run build` passes.
2. `npm run test:generate` runs (it starts with `npm run test:refs`, which checks every cross-reference between documents), and you have opened a few of the documents in `out/` that your change affects.
3. Keep the writing plain: short sentences, sentence-case headings, no jargon a small-business owner would need to look up. No em dashes.

By contributing you agree that your code is licensed under MIT, the same as the rest of the project's code.

Please follow the [code of conduct](CODE_OF_CONDUCT.md).
