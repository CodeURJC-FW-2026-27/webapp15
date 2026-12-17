let currentAlbumGroup = 1;
let maxGroups = Number(document.getElementById('maxGroups').textContent);
let loading = false;
console.log('Maximum Album groups: ' + maxGroups);

async function loadMoreAlbums() {
  const response = await fetch(`/homeAjax?group=${currentAlbumGroup}`)
  const newAlbums = await response.text();

  const vault = document.getElementById('albumVault');
  vault.insertAdjacentHTML('beforeend', newAlbums);
}

window.addEventListener('scroll', async function() {
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 100) {
    if (currentAlbumGroup <= maxGroups) {
      console.log('Scroll detected');
      await loadMoreAlbums();
      currentAlbumGroup++;
    }
  }
});