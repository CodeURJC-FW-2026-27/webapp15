async function loadEditForm (songId, songTitle) {  
  let albumId = document.getElementById("albumId").innerText;

  const response = await fetch(`/detail/${albumId}/songs/${songId}/edit`);
  const editForm = await response.text();

  const songSlot = document.getElementById(songTitle);
  let song = songSlot.querySelector('.song');
  song.classList.add('hidden');

  let formSpot = songSlot.querySelector('.editForm');
  formSpot.classList.remove('hidden');
  formSpot.innerHTML = editForm;
}

function hideEditForm (songTitle) {
  let songSlot = document.getElementById(songTitle);
  let song = songSlot.querySelector('.song');
  let formSpot = songSlot.querySelector('.editForm');
  
  song.classList.remove('hidden');
  formSpot.classList.add('hidden');
}