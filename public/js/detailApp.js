//add new song funcitons
let songVault = document.getElementById('songVault');
const id = songVault.dataset.albumId;

//form to add new song to album
async function processNewSong(event) {
    event.preventDefault(); 

    const formData = new FormData(event.target);
    const response = await fetch(`/processNewSong/${id}`, {
      method: "POST",
      body: new URLSearchParams(formData),
   })

   const newSongData = await response.json();

   const songVault = document.getElementById('songVault');

   const li = document.createElement('li');
   const title = document.createElement('span');
   title.textContent = newSongData.title;
   const info = document.createElement('span');
   info.textContent = ` runtime: ${newSongData.runtime}, BPM: ${newSongData.bpm}`;

   const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.textContent = 'Edit';
    editButton.classList.add('btn', 'btn-primary');
    editButton.addEventListener('click', () => {
        loadEditForm(newSongData._id, newSongData.title);
    });

   const deleteButton = document.createElement('form');
    deleteButton.method = 'GET';
    deleteButton.action = `/detail/${id}/songs/${newSongData._id}/delete/confirm`;
    deleteButton.style.display = 'inline';
    deleteButton.innerHTML = '<button type="submit" class="btn btn-primary">Delete</button>';

   li.appendChild(title);
   li.appendChild(document.createElement('br'));
   li.appendChild(info);
   li.appendChild(document.createElement('br'));
   li.appendChild(editButton);
   li.appendChild(deleteButton);

   songVault.appendChild(li);

   event.target.reset();
}



/* <button type="submit" class="btn btn-primary" onclick= "loadEditForm(`{{_id}}`, `{{title}}`)">
                                            Edit
                                        </button>   */

//edit song hide and show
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