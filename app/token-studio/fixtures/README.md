# Fixtures

Designs and examples made by published releases, for `core.test.mjs` and the CLI. Never edit or regenerate them to make a test pass; the policy is in [token studio](../../../docs/token-studio.md#compatibility). Nothing here reaches the site. Of `showcases.json`, only the hashes reach the CLI bundle.

| File | Made by |
| --- | --- |
| `<release>.json` | The published CLI, unmodified: `bambiui init <code>` with the code beside it, in an empty project. Kept as written, with its `output` |
| `0.5.0.code.txt`, `0.5.1.code.txt` | The `encode` function inside the published bundle of that release |
| `0.3.0.code.txt`, `0.4.0.code.txt` | `encode` in `core.ts` at the commit the package was built from, `aafa9d41` and `998922a9`. These two packages read codes but cannot make them: only the studio did, and `encode` is not in their bundles. Each published CLI reads its code and gives the design that went in |
| `defaults.txt` | The defaults inside the published 0.5.0 bundle. Those of 0.4.0 and 0.5.1 are the same, and those of 0.3.0 are a part of them |
| `showcases.json` | The published CLIs: the text of each file that `add` wrote. 0.3.0 has 38, and 0.4.0, 0.5.0 and 0.5.1 have 52. No text changed between these releases, so there is one per component |

`largest.mjs` is no fixture of a release: it builds the largest design that today's catalog allows, for the tests of the limit in `decode`.

Each design sets every token of its release (687 in 0.3.0, 912 since 0.4.0) and every foundation value to something other than the default, and leaves out Button so that the code lists its components. The values take turns between the lowest and highest number, references, colors, fonts and shadows, in a different order per release.

To make one again and compare it (network, and a clone with its Git history):

```sh
node app/token-studio/fixtures/make.mjs 0.4.0 /tmp/bambiui-0.4.0
diff /tmp/bambiui-0.4.0/0.4.0.json app/token-studio/fixtures/0.4.0.json
diff /tmp/bambiui-0.4.0/0.4.0.code.txt app/token-studio/fixtures/0.4.0.code.txt
```

The examples come from the four packages on npm. The script checks the SHA-1 of each and reads the texts out of the bundle without running it:

```sh
node app/token-studio/fixtures/showcases.mjs /tmp/showcases.json
diff /tmp/showcases.json app/token-studio/fixtures/showcases.json
```

`make.mjs` also writes the defaults of that release. After a release with new tokens, add its two files, and add it to `make.mjs` and to the test. New lines in `defaults.txt` come with the new token itself. After an approved migration, the test maps the old name or value to the new one; the files stay.
