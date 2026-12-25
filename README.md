# ponderosa-3d

Encrypted files for the pages at <https://yadan.net/lab/ponderosa/>. One folder per date. They are of no use without the password.

The website repository holds only the small password pages. They load the files from here, at
<https://omry.github.io/ponderosa-3d/>.

## Add a date

1. Add the new date to the open copy of the site, on a private computer. Keep the open copy out of both repositories.
   Use `tools/index.html` as its list page.
2. Put the password in a private file. Run `node tools/lock.mjs OPEN_DIR YADAN_NET/static/lab/ponderosa PASSWORD_FILE`.
   It writes the encrypted files here and the password pages there. It refuses a different password. Files that did not change stay as they are.
3. Push this repository first and wait until it is live. Then push the website.

Each date adds about 59 MB. GitHub Pages allows about 1 GB for each repository.
If this one fills up, start another one. `lock.mjs` takes its folder and address as the last two arguments.
