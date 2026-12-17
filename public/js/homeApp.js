let currentAlbumGroup = 1;
let maxGroups = Number(document.getElementById('maxGroups').textContent);
console.log(`Maximum Album Groups: ${maxGroups + 1}`);
let loading = false;



async function loadMoreAlbums() {
  const response = await fetch(`/homeAjax?group=${currentAlbumGroup}`)
  const newAlbums = await response.text();

  const vault = document.getElementById('albumVault');
  vault.insertAdjacentHTML('beforeend', newAlbums);
}



window.addEventListener('scroll', async function() {

  const albumGrid = document.getElementById('albumGrid');
  const bottom = albumGrid.getBoundingClientRect().bottom;

  if ( !loading && (bottom <= window.innerHeight + 100)) {
    loading = true
    console.log('Scroll detected');

    if (currentAlbumGroup <= maxGroups) {
      await loadMoreAlbums();
      currentAlbumGroup++;
      loading = false;
    }
  }

});