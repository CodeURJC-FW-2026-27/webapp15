// Client logic of the album form (shared by the new album page and the edit album page)


/* 1. INITIAL DATA ------------------------------------------------------------------------*/

const albumForm = document.getElementById('albumForm');
const albumId = albumForm.dataset.albumId; // empty when creating a new album
const nameInput = document.getElementById('inputName');
const coverInput = document.getElementById('inputAlbumCover');
const dateInput = document.getElementById('inputDate');

const MIN_DESCRIPTION_LENGTH = 50;
const MAX_DESCRIPTION_LENGTH = 500;

// The release date cannot be in the future
const today = new Date().toISOString().slice(0, 10);
dateInput.max = today;



/* 2. FIELD VALIDATION --------------------------------------------------------------------*/

// Validations that cannot be done only with HTML attributes (indexed by the field name)
const extraValidators = {
  name: (input) => /^[A-ZÁÉÍÓÚÑ]/.test(input.value.trim()) ? '' : 'The name must start with a capital letter',
  author: (input) => input.value.trim() === '' ? 'The author is a required field' : '',
  releaseDate: (input) => input.value > today ? 'The date cannot be in the future' : '',
  description: (input) => {
    const length = input.value.trim().length;
    if (length < MIN_DESCRIPTION_LENGTH || length > MAX_DESCRIPTION_LENGTH) {
      return `The description must be between ${MIN_DESCRIPTION_LENGTH} and ${MAX_DESCRIPTION_LENGTH} characters (now ${length})`;
    }
    return '';
  },
  cover: (input) => {
    const file = input.files[0];
    return (file && !file.type.startsWith('image/')) ? 'The file must be an image' : '';
  }
};

// Translates the HTML validation state of a field into a message
function getConstraintMessage(input) {
  const validity = input.validity;

  if (validity.valueMissing) return 'This field is required';
  if (validity.typeMismatch) return 'The format is not valid';
  if (validity.patternMismatch) return input.title;
  if (validity.rangeUnderflow || validity.rangeOverflow) return `The value must be between ${input.min} and ${input.max}`;
  if (validity.badInput) return 'The value is not valid';
  return '';
}

// Shows (or hides) the Bootstrap error below the field
function setFieldError(input, message) {
  const feedback = document.getElementById(`${input.id}Error`);
  feedback.textContent = message;
  input.classList.toggle('is-invalid', message !== '');
  input.classList.toggle('is-valid', message === '');
}

function validateField(input) {
  let message = getConstraintMessage(input);
  const extraValidator = extraValidators[input.name];

  if (message === '' && extraValidator) {
    message = extraValidator(input);
  }
  setFieldError(input, message);
  return message === '';
}

function validateForm() {
  let formValid = true;
  for (const input of albumForm.querySelectorAll('input:not([type=hidden]), select, textarea')) {
    if (!validateField(input)) {
      formValid = false;
    }
  }
  return formValid;
}



/* 3. AJAX VALIDATION OF THE NAME ---------------------------------------------------------*/

async function checkAlbumName() {
  if (!validateField(nameInput)) {
    return false;
  }

  const name = nameInput.value.trim();
  const response = await fetch(`/checkAlbumName?name=${encodeURIComponent(name)}&excludeId=${albumId}`);
  const nameCheck = await response.json();

  // The user may have kept typing while the server was answering
  if (nameInput.value.trim() !== name) {
    return false;
  }

  setFieldError(nameInput, nameCheck.message);
  return nameCheck.valid;
}



/* 4. COVER IMAGE: PREVIEW, REMOVE AND DRAG & DROP ----------------------------------------*/

function showCoverPreview(source) {
  document.getElementById('coverPreviewImage').src = source;
  document.getElementById('coverPreview').classList.remove('d-none');
}

function selectCover() {
  const file = coverInput.files[0];

  if (validateField(coverInput) && file) {
    showCoverPreview(URL.createObjectURL(file));
    document.getElementById('removeCover').value = 'false';
  }
}

function removeSelectedCover() {
  coverInput.value = '';
  document.getElementById('coverPreview').classList.add('d-none');
  document.getElementById('coverPreviewImage').src = '';
  coverInput.classList.remove('is-valid', 'is-invalid');

  // When editing, the server will delete the current image of the album
  if (albumId !== '') {
    document.getElementById('removeCover').value = 'true';
  }
}

function highlightDropZone(event) {
  event.preventDefault(); // needed to allow dropping
  document.getElementById('dropZone').classList.add('dropZoneActive');
}

function unhighlightDropZone() {
  document.getElementById('dropZone').classList.remove('dropZoneActive');
}

function dropCover(event) {
  event.preventDefault(); // avoids the browser opening the image
  unhighlightDropZone();

  if (event.dataTransfer.files.length > 0) {
    coverInput.files = event.dataTransfer.files;
    selectCover();
  }
} 



/* 5. FORM SUBMISSION WITH AJAX -----------------------------------------------------------*/

function setSaving(saving) {
  document.getElementById('saveSpinner').classList.toggle('d-none', !saving);
  document.getElementById('saveButton').disabled = saving;
}

function showErrorModal(messages) {
  const list = document.getElementById('errorModalList');
  list.innerHTML = '';

  for (const message of messages) {
    const item = document.createElement('li');
    item.textContent = message;
    list.appendChild(item);
  }
  bootstrap.Modal.getOrCreateInstance(document.getElementById('errorModal')).show();
}

// Marks below each field the errors detected by the server and shows them in the dialog
function showServerErrors(errors) {
  for (const [fieldName, message] of Object.entries(errors)) {
    const input = albumForm.querySelector(`[name="${fieldName}"]`);
    if (input) {
      setFieldError(input, message);
    }
  }
  showErrorModal(Object.values(errors));
}

async function saveAlbum(event) {
  event.preventDefault();

  const formValid = validateForm();
  const nameValid = await checkAlbumName();
  if (!formValid || !nameValid) {
    return;
  }

  setSaving(true);
  try {
    const formData = new FormData(albumForm);
    const response = await fetch(albumForm.getAttribute('action'), {
      method: 'POST',
      body: formData
    });
    const result = await response.json();

    if (result.valid) {
      window.location = result.url;
    } else {
      showServerErrors(result.errors);
    }
  } catch (error) {
    console.error(error);
    showErrorModal(['Could not connect with the server, please try again']);
  } finally {
    setSaving(false);
  }
}


