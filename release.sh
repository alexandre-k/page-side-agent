export VERSION="$(jq -r .version package.json)"
git tag -a "${VERSION}" -m "${VERSION}"
git  push origin "${VERSION}"
gh release create "${VERSION}" --title ""${VERSION}" --generate-notes
