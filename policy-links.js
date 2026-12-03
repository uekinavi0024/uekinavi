const labels = {
  terms: '利用規約', disclaimer: '免責事項', privacy: 'プライバシーポリシー',
  contractors: '造園業者向け登録規約', customers: '一般のお客様向け注意事項'
};

export function addPolicyLinks(container, documents) {
  const elements = documents.map(documentKey => {
    const link = document.createElement('a');
    link.href = '/policies/' + documentKey;
    link.textContent = labels[documentKey];
    return link;
  });
  container.replaceChildren();
  elements.forEach((link, index) => {
    if (index) container.append(' ／ ');
    container.append(link);
  });
}
