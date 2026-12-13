# Publish on GitHub Pages

The site is ready to serve from **main → /docs**. The repository also contains source data, so only publish a copy you want to make public.

## First publication from the ZIP

Extract the archive. Open a terminal in the folder containing `README.md`. Install [Git](https://git-scm.com/downloads), [GitHub CLI](https://cli.github.com/) and Python 3.10 or later.

```sh
gh auth login --hostname github.com --git-protocol https --web
python3 tools/publish.py
```

The second command runs local checks only. To create the **public** repository under the signed-in account, publish the verified contents and request Pages hosting, run the following command.

```sh
python3 tools/publish.py --public
```

To choose an organization, add `--owner` followed by its GitHub handle. Use `--name` to choose a different repository name. This helper is for an unmodified source archive without Git history. It adds the actual live links and social preview address before the first commit. It never overwrites an existing remote repository.

## Manual setup

1. Create an empty GitHub repository.
2. Push the extracted source tree to its `main` branch. Preserve `docs/` and the subdirectories inside it.
3. In **Settings → Pages**, choose **Deploy from a branch**, then **main**, **/docs**, and **Save**.
4. Open the published URL shown in Settings. For a manual setup, replace the links between the DEMO comments in the README and set the `og:image` URL in `docs/index.html` to the absolute URL of `images/almaty.jpg` on that site.

If Pages activation fails after a successful push, keep the repository and start at step 3. Use the manual setup for an existing repository or custom domain. A local HTML double-click requires the offline build described in [README.md](README.md).

## Links for sharing

Append a language query and a destination fragment to the published URL. For example, `?lang=en#lake` opens Big Almaty Lake in English. Omit the language to use the visitor's saved preference or browser language. English is the fallback.

| Key | Fragment | Destination |
| --- | --- | --- |
| 1 | `#city` | Central Almaty |
| 2 | `#square` | Republic Square |
| 3 | `#cathedral` | Ascension Cathedral |
| 4 | `#kok-tobe` | Kök Töbe |
| 5 | `#river` | Esentai River |
| 6 | `#lake` | Big Almaty Lake |
| 7 | `#peaks` | Tian Shan |
| 8 | `#trail` | Kazachka aerial image |

Supported languages are `en`, `zh`, `ru`, `kk` and `de`. The first load downloads around 19 MB, so check the site on mobile before sharing it widely.

[GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [GitHub CLI repository creation](https://cli.github.com/manual/gh_repo_create)
