export VERSION="v0.2.4"
git tag -a "${VERSION}" -m "${VERSION}"
git  push origin "${VERSION}"
gh release create "${VERSION}" --title ""${VERSION}" --generate-notes
