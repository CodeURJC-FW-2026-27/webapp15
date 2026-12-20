async function loadEditForm (songId, songTitle) {  

  const spinner = document.getElementById(`spinnerContainer${songTitle}`);
  const albumId = document.getElementById("albumId").innerText;
  const songSlot = document.getElementById(songTitle);
  let song = songSlot.querySelector('.song');
  let formSpot = songSlot.querySelector('.editForm'); 

  song.classList.add('hidden');
  spinner.classList.remove('hidden');
  const response = await fetch(`/detail/${albumId}/songs/${songId}/edit`);
  const editForm = await response.text();

  formSpot.classList.remove('hidden');
  formSpot.innerHTML = editForm;
  spinner.classList.add('hidden');

  console.log(`Editing Song: ${songTitle}`);
  
}


function hideEditForm (songTitle) {

  let songSlot = document.getElementById(songTitle);
  let song = songSlot.querySelector('.song');
  let formSpot = songSlot.querySelector('.editForm');
  
  song.classList.remove('hidden');
  formSpot.classList.add('hidden');
  console.log(`Canceled Edit on Song: ${songTitle}`);

}