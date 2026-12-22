//add new song funcitons
let songVault = document.getElementById('songVault');
const id = songVault.dataset.albumId;

songVault.addEventListener('submit', (e) => {
  console.log('1. submit received', e.target.className);
  const form = e.target;
  if (!form.classList.contains('editSongForm')) return;

  console.log('2. its edit form');
  const albumId = document.getElementById('albumId').innerText;
  const songSlot = form.closest('.editForm');
  previewEdit(e, albumId, form.dataset.songId, songSlot);
});

//form to add new song to album
async function processNewSong(event) {
    event.preventDefault(); 

    //const spinner = document.getElementById(`spinnerContainer${event}`);
    //spinner.classList.remove('hidden');

    const errors = getFormErrors(event.target);
    if (errors.length) {
      showErrorDialog(errors);
      return;
    }

    const formData = new FormData(event.target);
    const response = await fetch(`/processNewSong/${id}`, {
      method: "POST",
      body: new URLSearchParams(formData),
   })

   if (!response.ok) {
    showErrorDialog(await readErrorMessage(response, 'Song with same title already exists'));
    return;
  }
   const newSongData = await response.json();
songVault.appendChild(buildSongItem(newSongData));

//spinner.classList.add('hidden');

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

async function previewEdit(event, albumId, songId, songSlot) {
  event.preventDefault();
   console.log('3. previewEdit', albumId, songId);
  const form = event.target;
  const valid = validateForm(form)
  console.log('4. validation:', valid);
  const errors = getFormErrors(form);
  if (errors.length) {
    showErrorDialog(errors);
    return;
  }


  console.log('5. sending fetch')

  const response = await fetch(`/detail/${albumId}/songs/${songId}/edit/preview`, {
    method: 'POST',
    body: new URLSearchParams(new FormData(form)),
  });

  if (!response.ok) {
    alert(await readErrorMessage(response, 'Couldnt generate preview'));
    return;
  }

  // Contenedor justo debajo del formulario (se reutiliza si ya existe)
  let preview = form.parentElement.querySelector('.editPreview');
  if (!preview) {
    preview = document.createElement('div');
    preview.classList.add('editPreview');
    form.after(preview);
  }
  preview.innerHTML = await response.text();

  // Confirmar: reutiliza saveEdit, que hace el PUT con los campos ocultos
  preview.querySelector('.confirmEditForm').addEventListener('submit', (e) => {
    saveEdit(e, albumId, songId, songSlot);
  });

  // Volver: quita la vista previa y deja el formulario como estaba
  preview.querySelector('.backToEdit').addEventListener('click', () => preview.remove());

  preview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
const titleInput = document.getElementById('Sname');

let timer;
titleInput.addEventListener('input', () =>{
  clearTimeout(timer);
  timer= setTimeout(async () => {
    const params = new URLSearchParams({albumId: id, title: titleInput.value});
    try{
      const response = await fetch(`/checkSongTitle?${params}`);
      const result = await response.json();
      setFieldError(titleInput, result.valid ? '': result.message);
    } catch (e) {
      console.error(e);
    }
  }, 300)
});

const songForm = document.querySelector('.songForm');

const extraValidators ={
  title: (input) => input.value.trim() === '' ? 'The title is a required field' : '',
  runtime: (input) => {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(input.value.trim());
  if (!match) return 'The runtime must be in m:ss format (e.g. 3:45)';
  const total = Number(match[1]) * 60 + Number(match[2]);
  return total <= 0 ? 'The runtime must be longer than 0:00' : '';
}
};

function getConstraintMessage(input){
  const validity = input.validity;
  if (validity.valueMissing) return `This field is required`;
  if (validity.patternMismatch) return input.title;
  if (validity.tooLong) return `The maximum length is ${input.maxLength} characters`;
  return '';
}

function setFieldError(input, message) {
  const feedback = document.getElementById(`${input.id}Error`)
  feedback.textContent = message;
  input.classList.toggle('is-invalid', message !== '');
  input.classList.toggle('is-valid', message === '');
}

function validateField(input) {
  let message = getConstraintMessage(input);
  const extraValidator = extraValidators[input.name];
  if (message === '' && extraValidator) message = extraValidator(input);
  setFieldError(input, message);
  return message === '';
}

function validateForm(form) {
  let formValid = true;
  for (const input of form.querySelectorAll('input[type=text')){
    if (!validateField(input)) formValid = false;
  }
  return formValid;
}

async function readErrorMessage(response, fallback = 'Error') {
  try {
    const err = await response.json();
    return err.message || fallback;
  } catch (e) {
    return fallback;
  }
}

async function saveEdit(event, albumId, songId, songSlot) {
  event.preventDefault();

  const response = await fetch(`/detail/${albumId}/songs/${songId}`, {
    method: 'PUT',
    body: new URLSearchParams(new FormData(event.target)),
  });

  if (!response.ok) {
    alert(await readErrorMessage(response, 'couldnt save edit'));
    return;
  }

  const updated = await response.json();
  songSlot.replaceWith(buildSongItem(updated));
}

//crear la cancion
function buildSongItem(song) {
  const li = document.createElement('li');
  li.id = song.title;

  const songDiv = document.createElement('div');
  songDiv.classList.add('song');

  const title = document.createElement('span');
  title.textContent = song.title;
  const info = document.createElement('span');
  info.textContent = ` runtime: ${song.runtime}, BPM: ${song.bpm}`;

  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.textContent = 'Edit';
  editButton.classList.add('btn', 'btn-primary');
  editButton.addEventListener('click', () => loadEditForm(song._id, song.title));

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.textContent = 'Delete';
  deleteButton.classList.add('btn', 'btn-primary');
  deleteButton.addEventListener('click', () => loadDeleteConfirm(song._id, song.title));

  songDiv.append(title, document.createElement('br'), info, document.createElement('br'),
                 editButton, ' ', deleteButton);

  const formSpot = document.createElement('div');
  formSpot.classList.add('editForm', 'hidden');

  const spinner = document.createElement('div');
  spinner.id = `spinnerContainer${song.title}`;
  spinner.classList.add('hidden');
  spinner.innerHTML = '<div class="spinner-border" role="status"></div>';

  li.append(songDiv, formSpot, spinner);
  return li;
}

//mostrar errores
function showErrorDialog(messages) {
  const list = Array.isArray(messages) ? messages : [messages];
  const body = document.getElementById('errorModalBody');
  body.innerHTML = '';

  const ul = document.createElement('ul');
  list.forEach((m) => {
    const li = document.createElement('li');
    li.textContent = m;          // textContent avoids injecting HTML
    ul.appendChild(li);
  });
  body.appendChild(ul);

  bootstrap.Modal.getOrCreateInstance(document.getElementById('errorModal')).show();
}

function getFormErrors(form) {
  const errors = [];
  for (const input of form.querySelectorAll('input[type=text]')) {
    if (!validateField(input)) {
      const label = form.querySelector(`label[for="${input.id}"]`);
      const name = label ? label.textContent.replace(':', '').trim() : input.name;
      const message = document.getElementById(`${input.id}Error`).textContent;
      errors.push(`${name}: ${message}`);
    }
  }
  return errors;
}