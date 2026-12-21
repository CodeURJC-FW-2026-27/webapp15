import { ObjectId } from 'mongodb';

export const GENRES = [
  { value: 'hyperpop', label: 'Hyperpop' },
  { value: 'EDM', label: 'EDM' },
  { value: 'k-pop', label: 'K-pop' },
  { value: 'rock', label: 'Rock' },
  { value: 'pop', label: 'Pop' },
  { value: 'rap', label: 'Rap' },
  { value: 'bachata', label: 'Bachata' },
  { value: 'reggaeton', label: 'Reggaetón' },
  {value: 'vocaloid', label: 'Vocaloid'}
];


export function swapDateFormat(date) {
  return date.split('-').reverse().join('-');
}

export async function validateAlbumName(albumVault,rawName,excludeId = null) { //async is for use await for mongodb
  const name = (rawName || '').trim();

  if (name === '') { //check is name is empty 
    return 'The name is a required field'; 
  } 

  if (name[0] !== name[0].toUpperCase() || name[0] === name[0].toLowerCase()) { //check if first letter of name is capital letter
    return 'The name must start with a capital letter';
  }
  const filter = { lowerCaseName: name.toLowerCase() }; //check if name already exists is lowercase,halo,HALO,Halo

   if (excludeId) filter._id = { $ne: new ObjectId(excludeId) };//if we edit an album it lets us save it with the same name


  if (await albumVault.findOne(filter)) {
    return 'An album with that name already exists';
  }
  return null;
}


export async function validateAlbum(albumVault, body, file, { excludeId = null, coverRequired = true } = {}) {
  const errors = {};

  const name = (body.name || '').trim(); //save at name what the user enter at name

  const nameError = await validateAlbumName(albumVault, name, excludeId);

  if (nameError) errors.name = nameError;
  

  const author = (body.author || '').trim();
  if (author === '') errors.author = 'The author is a required field';
  else if (author.length > 100) errors.author = 'The author cannot exceed 100 characters';

  const genre = (body.genre || '').trim();
  if (genre === '') errors.genre = 'The genre is a required field';
  else if (!GENRES.some(g => g.value === genre)) errors.genre = 'Select a valid genre';

  const leadSingle = (body.leadSingle || '').trim();
  if (leadSingle === '') {
    errors.leadSingle = 'The YouTube link is a required field';
  } else if (!/^https:\/\/www\.youtube\.com\/embed\/[A-Za-z0-9_-]{11}$/.test(leadSingle)) {
    errors.leadSingle = 'Enter a link of the type https://www.youtube.com/embed/XXXXXXXXXXX';
  }

  const releaseDate = body.releaseDate || '';
  const date = new Date(releaseDate);
  if (releaseDate === '') {
    errors.releaseDate = 'The date is a required field';
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)
             || Number.isNaN(date.getTime())
             || date.toISOString().slice(0, 10) !== releaseDate) {
    errors.releaseDate = 'Enter a valid date';
  } else if (releaseDate < '1900-01-01' || date > new Date()) {
    errors.releaseDate = 'The date must be between 1900 and today';
  }

  const description = (body.description || '').trim();
  if (description.length < 50 || description.length > 500) {
    errors.description = 'The description must be between 50 and 500 characters';
  }

  if (file) {
    if (!file.mimetype.startsWith('image/')) errors.cover = 'The file must be an image';
  } else if (coverRequired) {
    errors.cover = 'You must upload a cover';
  }

  return { errors, data: { name, author, genre, leadSingle, releaseDate, description } };
}


