"""Create a new public project and serve docs/ via GitHub Pages. Dry run by default."""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = "tools/files.sha256"
DESCRIPTION = "Explore Almaty and the Tian Shan in an interactive 3D map with five languages and an offline build."


def run(*args, data=None, output=False):
    result = subprocess.run(args, cwd=ROOT, text=True, check=True, input=data,
                            stdout=subprocess.PIPE if output else None)
    if output:
        return result.stdout.strip()


def verified_paths():
    """Use only files in the shipped archive. Never stage the entire working directory."""
    paths = []
    for line in (ROOT / MANIFEST).read_text(encoding="utf-8").splitlines():
        digest, name = line.split("  ", 1)
        path = ROOT / name
        if path.is_symlink() or not path.resolve().is_relative_to(ROOT) or not path.is_file():
            sys.exit(f"Missing or invalid archive path: {name}")
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            sys.exit(f"{name} differs from the source archive. See PUBLISH.md for manual setup.")
        paths.append(name)
    return paths + [MANIFEST]


def customize(url):
    readme = ROOT / "README.md"
    links = (f"[**Open the 3D map**]({url}) · [River flight]({url}#river) · "
             f"[Big Almaty Lake]({url}#lake) · [Tian Shan]({url}#peaks) · [Data](DATA.md)")
    updated = re.sub(r"<!-- DEMO -->.*?<!-- /DEMO -->",
                     "<!-- DEMO -->\n" + links + "\n<!-- /DEMO -->",
                     readme.read_text(encoding="utf-8"), flags=re.S)
    readme.write_text(updated, encoding="utf-8")
    index = ROOT / "docs/index.html"
    html = index.read_text(encoding="utf-8")
    html = html.replace('content="images/almaty.jpg"', f'content="{url}images/almaty.jpg"')
    html = html.replace('<meta property="og:type"', f'<meta property="og:url" content="{url}" />\n    <meta property="og:type"')
    index.write_text(html, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--public", action="store_true", help="Create a public GitHub repo, push main and enable Pages")
    parser.add_argument("--owner", help="Organization handle. Default: current GitHub.com account")
    parser.add_argument("--name", default="Almaty-Digital-Twin", help="Name for the new repository")
    args = parser.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,99}", args.name):
        parser.error("Choose a repository name made up of letters, digits, hyphens, periods or underscores.")
    if args.owner and not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9-]{0,38}", args.owner):
        parser.error("Provide only the GitHub handle.")
    paths = verified_paths()
    run(sys.executable, "tests/check.py")
    print(f"Verified {len(paths)} files for {args.name}.")
    if not args.public:
        print("Local check complete. No account access or publication. See PUBLISH.md to go live.")
        return
    if (ROOT / ".git").exists():
        sys.exit("This directory already has Git history. See PUBLISH.md for an existing checkout.")
    if not all(shutil.which(tool) for tool in ("gh", "git")):
        sys.exit("Install Git and GitHub CLI first. See PUBLISH.md.")
    os.environ["GH_HOST"] = "github.com"
    user = json.loads(run("gh", "api", "--hostname", "github.com", "user", output=True))
    owner = args.owner or user["login"]
    repo = f"{owner}/{args.name}"
    url = f"https://{owner.lower()}.github.io/{args.name}/"
    print(f"Creating public repository https://github.com/{repo}", flush=True)
    # Creating first makes a name conflict fail before any source or local Git state is changed.
    run("gh", "repo", "create", repo, "--public", "--description", DESCRIPTION,
        "--homepage", url)
    customize(url)
    # Refresh checksums for the two files that received the live URL.
    updated = [hashlib.sha256((ROOT / p).read_bytes()).hexdigest() + "  " + p
               for p in paths if p != MANIFEST]
    (ROOT / MANIFEST).write_text("\n".join(updated) + "\n", encoding="utf-8")
    run("git", "init", "--initial-branch=main")
    run("git", "remote", "add", "origin", f"https://github.com/{repo}.git")
    run("git", "add", "--force", "--", *paths)
    email = f'{user["id"]}+{user["login"]}@users.noreply.github.com'
    run("git", "-c", f'user.name={user["login"]}', "-c", f'user.email={email}',
        "commit", "-m", "Publish Almaty and Tian Shan 3D explorer")
    run("git", "-c", "credential.https://github.com.helper=",
        "-c", "credential.https://github.com.helper=!gh auth git-credential",
        "push", "--set-upstream", "origin", "main")
    print(f"Source: https://github.com/{repo}", flush=True)
    try:
        run("gh", "api", "--hostname", "github.com", "--method", "POST", f"repos/{repo}/pages",
            "--input", "-", data=json.dumps({"source": {"branch": "main", "path": "/docs"}}), output=True)
    except subprocess.CalledProcessError:
        sys.exit(f"Source pushed. Check https://github.com/{repo}/settings/pages and select main /docs.")
    print(f"Pages build requested. Check https://github.com/{repo}/settings/pages for status.")
    print(f"Expected demo after deployment: {url}")
    print(f"Lake view in English: {url}?lang=en#lake")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as err:
        sys.exit(f"Command failed ({err.returncode}): {err.cmd[0]}. See the message above and PUBLISH.md.")
