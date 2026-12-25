# Fixtures

Designs made by published releases, for `core.test.mjs`. Never edit or regenerate them to make a test pass; the policy is in [token studio](../../../docs/token-studio.md#compatibility). Nothing here reaches the CLI bundle or the site.

| File | Made by |
| --- | --- |
| `<release>.json` | The published CLI, unmodified: `bambiui init <code>` with the code beside it, in an empty project. Kept as written, with its `output` |
| `0.5.0.code.txt` | The `encode` function inside the published 0.5.0 bundle |
| `0.3.0.code.txt`, `0.4.0.code.txt` | `encode` in `core.ts` at the commit the package was built from, `aafa9d41` and `998922a9`. These two packages read codes but cannot make them: only the studio did, and `encode` is not in their bundles. Each published CLI reads its code and gives the design that went in |
| `defaults.txt` | The defaults inside the published 0.5.0 bundle. Those of 0.4.0 are the same, and those of 0.3.0 are a part of them |

Each design sets every token of its release (687 in 0.3.0, 912 in 0.4.0 and 0.5.0) and every foundation value to something other than the default, and leaves out Button so that the code lists its components. The values take turns between the lowest and highest number, references, colors, fonts and shadows, in a different order per release.

To make one again and compare it (network, and a clone with its Git history):

```sh
node app/token-studio/fixtures/make.mjs 0.4.0 /tmp/bambiui-0.4.0
diff /tmp/bambiui-0.4.0/0.4.0.json app/token-studio/fixtures/0.4.0.json
diff /tmp/bambiui-0.4.0/0.4.0.code.txt app/token-studio/fixtures/0.4.0.code.txt
```

It also writes the defaults of that release. After a release with new tokens, add its two files, and add it to `make.mjs` and to the test. New lines in `defaults.txt` come with the new token itself. After an approved migration, the test maps the old name or value to the new one; the files stay.
