let currentAlbumGroup = 1;
const maxGroups = Number(document.getElementById('maxGroups').textContent);
console.log(`Maximum Album Groups: ${maxGroups}`);
let loading = false;
const spinner = document.getElementById('spinnerContainer');



async function loadMoreAlbums() {
  
  const genreSearch = document.getElementById('genreSearch');
  let response;

  if (genreSearch) {
    response = await fetch(`/genreAjax`);
  }
  else {
    response = await fetch(`/homeAjax?group=${currentAlbumGroup}`);
  }
  
  const newAlbums = await response.text();

  const vault = document.getElementById('albumVault');
  vault.insertAdjacentHTML('beforeend', newAlbums);
}



window.addEventListener('scroll', async function() {

  const albumGrid = document.getElementById('albumGrid');
  const bottom = albumGrid.getBoundingClientRect().bottom;

  if ( !loading && (bottom <= window.innerHeight)) {

    if (currentAlbumGroup < maxGroups) {
      console.log('Scroll detected');
      loading = true;
      spinner.classList.remove('spinnerHidden');

      try {
          await loadMoreAlbums();
          currentAlbumGroup++;
      } 
      catch(error) {
        alert(`Error: ${error}`);
        console.log(error);
      }
      finally {
          loading = false;
          spinner.classList.add('spinnerHidden');
      }
    }
  }

});