(() => {
  const KIRACOME_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxhkSNb0V2lK-ij5BhuZhyHCSC2yEPtL3lXVK0zuNafYpSqpLp9cYDo4Fj_pS0YukBVXw/exec?content=kiracome';
  const categorySelect = document.querySelector('#category-select');
  const tagSelect = document.querySelector('#tag-select');
  const content = document.querySelector('#content');
  const syncStatus = document.querySelector('#sync-status');
  const emptyTagValue = '__no_tag__';
  let items = [];
  let toastTimer;

  if (!categorySelect || !tagSelect || !content || !syncStatus) return;

  categorySelect.addEventListener('change', () => {
    updateTagOptions();
    renderSelection();
  });
  tagSelect.addEventListener('change', renderSelection);

  window.receiveTanuKiracome = data => {
    if (!data || data.content !== 'kiracome' || !Array.isArray(data.items)) {
      syncStatus.textContent = 'キラコメデータの形式を確認できませんでした。';
      return;
    }
    if (data.error) {
      syncStatus.textContent = 'キラコメデータを読み込めませんでした: ' + data.error;
      return;
    }

    items = data.items.filter(item => item && item.category && item.template);
    populateCategories();
    updateTagOptions();
    renderSelection();
    syncStatus.textContent = '最新データを表示中です ᐢ⓿ᴥ⓿ᐢ';
  };

  const dataScript = document.createElement('script');
  const timeout = window.setTimeout(() => {
    dataScript.remove();
    syncStatus.textContent = '最新データを取得できません。GASの公開設定とデプロイを確認してください。';
  }, 15000);
  dataScript.src = KIRACOME_ENDPOINT + '&callback=receiveTanuKiracome&_=' + Date.now();
  dataScript.onerror = () => {
    window.clearTimeout(timeout);
    syncStatus.textContent = '最新データを取得できません。GASの公開設定とデプロイを確認してください。';
  };
  window.receiveTanuKiracome = ((receive) => data => {
    window.clearTimeout(timeout);
    receive(data);
  })(window.receiveTanuKiracome);
  document.head.append(dataScript);

  function populateCategories() {
    const previous = categorySelect.value;
    const categories = [...new Set(items.map(item => String(item.category).trim()).filter(Boolean))];
    categorySelect.replaceChildren(new Option('カテゴリを選択', ''));
    categories.forEach(category => categorySelect.add(new Option(category, category)));
    categorySelect.value = categories.includes(previous) ? previous : '';
  }

  function updateTagOptions() {
    const category = categorySelect.value;
    const previous = tagSelect.value;
    const tags = [...new Set(items
      .filter(item => String(item.category).trim() === category)
      .map(item => String(item.tag || '').trim()))];
    tagSelect.replaceChildren(new Option('すべてのタグ', ''));
    tags.filter(Boolean).forEach(tag => tagSelect.add(new Option(tag, tag)));
    if (tags.includes('')) tagSelect.add(new Option('タグなし', emptyTagValue));
    tagSelect.disabled = !category;
    tagSelect.value = [...tagSelect.options].some(option => option.value === previous) ? previous : '';
  }

  function renderSelection() {
    content.replaceChildren();
    if (!items.length) {
      showEmpty('公開中の定型文はありません。');
      return;
    }
    if (!categorySelect.value) {
      showEmpty('カテゴリとタグを選ぶと、キラコメが表示されます。');
      return;
    }

    const selectedCategory = categorySelect.value;
    const selectedTag = tagSelect.value;
    const filtered = items.filter(item => {
      const matchesCategory = String(item.category).trim() === selectedCategory;
      const itemTag = String(item.tag || '').trim();
      const matchesTag = !selectedTag || (selectedTag === emptyTagValue ? !itemTag : itemTag === selectedTag);
      return matchesCategory && matchesTag;
    });

    if (!filtered.length) {
      showEmpty('このカテゴリとタグに該当するキラコメはありません。');
      return;
    }

    const section = document.createElement('section');
    section.className = 'scene-group';
    const heading = document.createElement('h2');
    heading.className = 'scene-title';
    heading.textContent = selectedCategory + (selectedTag ? ' / ' + (selectedTag === emptyTagValue ? 'タグなし' : selectedTag) : ' / すべてのタグ');
    const list = document.createElement('div');
    list.className = 'message-list';

    filtered.forEach(item => {
      const row = document.createElement('div');
      row.className = 'message-row';
      const textWrap = document.createElement('div');
      textWrap.className = 'message-copy';
      if (item.display_name) {
        const name = document.createElement('h3');
        name.className = 'message-name';
        name.textContent = item.display_name;
        textWrap.append(name);
      }
      const snippet = document.createElement('div');
      snippet.className = 'message-text';
      snippet.textContent = item.template;
      textWrap.append(snippet);

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'copy-btn';
      button.textContent = 'コピー';
      button.addEventListener('click', () => copyText(item.template, button));
      row.append(textWrap, button);
      list.append(row);
    });

    section.append(heading, list);
    content.append(section);
  }

  function showEmpty(message) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = message;
    content.append(empty);
  }

  async function copyText(text, button) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const field = document.createElement('textarea');
      field.value = text;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.append(field);
      field.select();
      const copied = document.execCommand('copy');
      field.remove();
      if (!copied) return;
    }

    const toast = document.querySelector('#toast');
    if (toast) {
      toast.classList.add('show');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2000);
    }
    button.textContent = '完了!';
    button.classList.add('copied');
    window.setTimeout(() => {
      button.textContent = 'コピー';
      button.classList.remove('copied');
    }, 1200);
  }
})();
