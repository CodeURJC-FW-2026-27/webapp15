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

   if (!response.ok) {
    let message = 'Error';
    try{
      const error = await response.json();
      message = error.message || message;
    return
    } catch (e) {

    }
    alert(message);
    return
   }

   const newSongData = await response.json();

   const li = document.createElement('li');
   li.id = newSongData.title;

   const songDiv = document.createElement('div');
   songDiv.classList.add('song');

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

   const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.textContent = 'Delete';
    deleteButton.classList.add('btn', 'btn-primary');
    deleteButton.addEventListener('click', () => {
        loadDeleteConfirm(newSongData._id, newSongData.title);
    });

   songDiv.append(
    title,
    document.createElement('br'),
    info,
    document.createElement('br'),
    editButton,
    ' ',
    deleteButton
   );

   const formSpot = document.createElement('div');
   formSpot.classList.add('editForm', 'hidden');

   const spinner = document.createElement('div');
   spinner.id = `spinnerContainer${newSongData.title}`;
   spinner.classList.add('hidden');
   spinner.innerHTML = '<div class="spinner-border" role="status"></div>';

   li.append(songDiv, formSpot, spinner);

   songVault.appendChild(li);

   event.target.reset();
}
//**********************************************************************************************************
/* <button type="button" class="btn btn-primary" onclick = "loadDeleteConfirmFragment(`{{_id}}`, `{{title}}`)">
                                            <a>Delete</a>
                                        </button>*/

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


//deleet song from album
//confirm
async function loadDeleteConfirm(songId, songTitle){
  const spinner = document.getElementById(`spinnerContainer${songTitle}`);
  const albumId = document.getElementById("albumId").innerText;
  const songSlot = document.getElementById(songTitle);
  const song = songSlot.querySelector('.song');
  const formSpot = songSlot.querySelector('.editForm');

  song.classList.add('hidden');
  spinner.classList.remove('hidden');

  try{
    const response = await fetch(`/detail/${albumId}/songs/${songId}/delete-fragment`);
    if (!response.ok) throw new Error(response.status);

    formSpot.innerHTML = await response.text();
    formSpot.classList.remove('hidden');

    formSpot.querySelector('.confirmYes').addEventListener('click', () => {
      deleteSong(albumId, songId, songTitle);
    });

    formSpot.querySelector('.confirmNo').addEventListener('click', () => {
      formSpot.classList.add('hidden');
      formSpot.innerHTML = '';
      song.classList.remove('hidden');
    });
  } catch (error) {
    console.error(error);
    song.classList.remove('hidden');
    alert('Error loading delete confirmation. Please try again.');
  } finally {
    spinner.classList.add('hidden');
  }
}

//delete function
async function deleteSong(albumId, songId, songTitle) {
  try {
    const response = await fetch(`/detail/${albumId}/songs/${songId}/delete`, {
      method: 'DELETE'
    });
     if (!response.ok) {
      alert('Error deleting song. Please try again.');
      return;
     }

     document.getElementById(songTitle).remove();
  } catch (error) {
    console.error(error);
    alert('Error deleting song. Please try again.');
  }
}

// DELETE ALBUM ------------------------------------------------------------------

// Shows the confirmation dialog
function loadDeleteConfirmAlbum(albumId) {
  const modalElement = document.getElementById('deleteAlbumModal');

  document.getElementById('confirmDeleteAlbum').onclick = () => {
    bootstrap.Modal.getInstance(modalElement).hide();
    deleteAlbum(albumId);
  };

  bootstrap.Modal.getOrCreateInstance(modalElement).show();
}

// Deletes the album with AJAX
async function deleteAlbum(albumId) {
  const spinner = document.getElementById('deleteAlbumSpinner');
  spinner.classList.remove('d-none');

  try {
    const response = await fetch(`/delete/${albumId}`, { method: 'DELETE' });
    const result = await response.json();

    if (result.ok) {
      window.location = '/home';
      return;
    }
    showAlbumError(result.message);
  } catch (error) {
    console.error(error);
    showAlbumError('Could not connect with the server, please try again');
  } finally {
    spinner.classList.add('d-none');
  }
}

// Shows the error in the shared error dialog
function showAlbumError(message) {
  const list = document.getElementById('errorModalList');
  list.innerHTML = '';
  const item = document.createElement('li');
  item.textContent = message;
  list.appendChild(item);
  bootstrap.Modal.getOrCreateInstance(document.getElementById('errorModal')).show();
} 
// validate while writing
const titleInput = document.querySelector('.songForm input[name="title]');
const titleMsg = document.getElementById('titleMessage')

let timer;
titleInput.addEventListener('input', () =>{
  clearTimeout(timer);
  timer= setTimeout(async () => {
    const params = new URLSearchParams({albumId: id, title: titleInput.value});
    try{
      const response = await fetch(`/checkSongTitle?${params}`);
      const result = await response.json();
      titleMsg.textContent = result.message;
      titleInput.classList.toggle('is-invalid', !result.valid);
    } catch (e) {
      console.error(e);
    }
  }, 300)
});
