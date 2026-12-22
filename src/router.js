// IMPORTS & PRESETS --------------------------------------------------------------------------------------------------
import express from 'express';
import { MongoClient, ObjectId } from 'mongodb';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import * as utils from './albumHandler.js';

const router = express.Router();

router.use(express.json()); 

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname).toLowerCase());
  }
});
const upload = multer({ storage });
//-----------------------------------------------------------------------------------------------------------------------



// CREATION OF DATABASE ON MONGO DB IF NOT FOUND -------------------------------------------------------
  const client = new MongoClient('mongodb://127.0.0.1:27017');

  await client.connect();

  const db = client.db('recordScratch');
  const albumVault = db.collection('albumVault');
  const songVault = db.collection('songVault');

  let albumsDocumentCount = await albumVault.countDocuments();  
  let songsDocumentCount = await songVault.countDocuments();

  if (albumsDocumentCount === 0) {

    let jsonData = fs.readFileSync('./public/resources/database_initials/albumVault.json','utf-8');
    let data = JSON.parse(jsonData);

    await albumVault.insertMany(data);

    console.log("Initial albums inserted to database");
  }
  albumsDocumentCount = await albumVault.countDocuments(); //TO UPDATE VALUE FOR LATER USE

  if (songsDocumentCount === 0) {
    let jsonData = fs.readFileSync('./public/resources/database_initials/songVault.json','utf-8');
    let data = JSON.parse(jsonData);

    await songVault.insertMany(data);
    console.log("Initial songs inserted to database");
  }
  songsDocumentCount = await songVault.countDocuments(); //TO UPDATE VALUE FOR LATER USE  
//-----------------------------------------------------------------------------------------------------



// CREATED SONGS VALIDATION ----------------------------------------------------------------------
  function validateSong(body) {
    const title = body.title?.trim();
    const runtime = body.runtime?.trim();
    const bpm = parseInt(body.bpm);
    const number = parseInt(body.number);

    if (!/^[0-9]{1,2}:[0-5][0-9]$/.test(runtime ?? '')) {
      return { error: 'Duration must be in format X:YY with YY being equal or less than 60' };
    }
    if (Number.isNaN(bpm) || bpm < 40 || bpm > 240) {
      return { error: 'BPM must be a number betwen 40 and 240' };
    }

    return { data: { title, runtime, bpm, number } };
  }

  function renderError(res, status, message, backUrl = '/home/1') {
    return res.status(status).render('error', { status, message, backUrl });
  }
//-----------------------------------------------------------------------------------------------



// HOME PAGE -------------------------------------------------------------------------------
  let shownAlbumsArray;
  let albumGenreMatches = [];

  router.get('/home', async (req,res) => {

    let reqName = req.query.search;
    const reqGenre = req.query.genre;
    let shownAlbumsArray = [];
    let maxGroups = 0;
    let found;
    let genreSearch = false;

    //IF NAME SEARCH QUERY
      if (reqName) { 
        reqName = reqName.toLowerCase();
        let foundAlbum = await albumVault.findOne({lowerCaseName: reqName});
        
        if (foundAlbum) {
          shownAlbumsArray.push(foundAlbum);
          found = true;
          console.log(`Found match with name = ${reqName}`);
        }
        else {
          found = false;
          console.log(`No match found with name = ${reqName}`);
        }
      }

    //IF GENRE FILTER QUERY
      else if (reqGenre) {
        albumGenreMatches = await albumVault.find({genre: reqGenre}).toArray();

        if (albumGenreMatches.length > 0) {
          genreSearch = true;

          maxGroups = Math.trunc(albumGenreMatches.length / 6);
          if ( (albumGenreMatches.length % 6) !== 0) 
            maxGroups++

          found = true;
          console.log(`Found ${albumGenreMatches.length} album(s) matching genre = ${reqGenre}`);

          shownAlbumsArray = albumGenreMatches.splice(0,6);
        }
        else {
          found = false;
          console.log(`No album(s) found matching genre = ${reqGenre}`);
        }
      }

    //IF NORMAL HOME PAGE
      else {
        maxGroups = Math.trunc(albumsDocumentCount / 6);
        if ( (albumsDocumentCount % 6) !== 0) {
          maxGroups++
        }
        shownAlbumsArray = await albumVault.find().sort({_id: 1}).limit(6).toArray();
        found = true;
      }

    res.render('home', {
      home: true,
      found,
      shownAlbumsArray,
      maxGroups,
      genreSearch
    });

  });


  router.get('/homeAjax', async (req,res) => {

    const currentAlbumGroup = Number(req.query.group);
    shownAlbumsArray = await albumVault.find().skip(currentAlbumGroup * 6).limit(6).toArray();

    res.render('albumDisplay', {
      shownAlbumsArray
    });
  });


  router.get('/genreAjax', async (req,res) => {

    if (albumGenreMatches.length > 6) {
      shownAlbumsArray = albumGenreMatches.splice(0,6);
    }
    else {
      shownAlbumsArray = albumGenreMatches;
    }

    res.render('albumDisplay', {
      shownAlbumsArray
    });
  });
// --------------------------------------------------------------------------------------------


// HELPER FUNCTIONS FOR NEW ALBUM PAGE ------------------------------------------------------------------------------
 
  function renderNotFound(res) {
    return renderError(res, 404, 'Album not found', '/home/1');
  }

  function renderAlbumForm(res, { albumId = null, errors = {}, values = {} }) {
    const isEdit = albumId !== null;
    res.render('new_element', {
      isEdit,
      albumId: isEdit ? albumId : '',
      formTitle: isEdit ? 'Edit Album' : 'New Album',
      action: isEdit ? `/edit/${albumId}` : '/new_element',
      cancelUrl: isEdit ? `/detail/${albumId}` : '/home',
      errors,
      values,
      genreOptions: utils.GENRES.map(g => ({ ...g, selected: g.value === values.genre }))
    });
  }
  // AJAX: checks the album name while the user is typing
  router.get('/checkAlbumName', async (req, res) => {
    const excludeId = ObjectId.isValid(req.query.excludeId) ? req.query.excludeId : null;
    const error = await utils.validateAlbumName(albumVault, req.query.name, excludeId);

    res.json({ valid: error === null, message: error ?? '' });
  });
//---------------------------------------------------------------------------------------------------



// NEW ALBUM PAGE -----------------------------------------------------------------------------------
  router.get('/new_element', (req, res) => {
    renderAlbumForm(res, {});
  });

  router.post('/new_element', upload.single('cover'), async (req, res) => {
    const { errors, data } = await utils.validateAlbum(albumVault, req.body, req.file);

    if (Object.keys(errors).length > 0) {
           if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ valid: false, errors });
    }

    const result = await albumVault.insertOne({
      ...data,
      cover: req.file.filename,
      releaseDate: utils.swapDateFormat(data.releaseDate),
      lowerCaseName: data.name.toLowerCase()
    });

    albumsDocumentCount = await albumVault.countDocuments();
    res.json({ valid: true, url: `/detail/${result.insertedId}` });
  });
//-------------------------------------------------------------------------------------------------------



// EDIT ALBUM PAGE -----------------------------------------------------------------------------------
  router.get('/edit/:id', async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) return renderNotFound(res);

    const album = await albumVault.findOne({ _id: new ObjectId(req.params.id) });
    if (!album) return renderNotFound(res);

    renderAlbumForm(res, {
      albumId: req.params.id,
      values: { ...album, releaseDate: utils.swapDateFormat(album.releaseDate) }
    });
  });


  router.post('/edit/:id', upload.single('cover'), async (req, res) => {
    const discardFile = () => { if (req.file) fs.unlink(req.file.path, () => {}); };

      if (!ObjectId.isValid(req.params.id)) {
      discardFile();
      return res.status(404).json({ valid: false, errors: { album: 'Album not found' } });
    }

    const album = await albumVault.findOne({ _id: new ObjectId(req.params.id) });
    if (!album) {
      discardFile();
      return res.status(404).json({ valid: false, errors: { album: 'Album not found' } });
    }
    const { errors, data } = await utils.validateAlbum(albumVault, req.body, req.file, {
      excludeId: req.params.id,
      coverRequired: false
    });

    if (Object.keys(errors).length > 0) {
           discardFile();
      return res.status(400).json({ valid: false, errors });
    }

    const changes = {
      ...data,
      releaseDate: utils.swapDateFormat(data.releaseDate),
      lowerCaseName: data.name.toLowerCase()
    };

    if (req.file) {
      changes.cover = req.file.filename;
    } else if (req.body.removeCover === 'true') {
      changes.cover = null;
    }

    await albumVault.updateOne({ _id: album._id }, { $set: changes });

    // The old cover is deleted if it has been replaced or removed
    if (album.cover && changes.cover !== undefined) {
      fs.unlink(path.join('uploads', album.cover), () => {});
    }

    if (data.name !== album.name) {
      await songVault.updateMany({ album: album.name }, { $set: { album: data.name } });
    }

    res.json({ valid: true, url: `/detail/${req.params.id}` });
  });
//------------------------------------------------------------------------------------------------------------------


// DELETE ALBUM ------------------------------------------------------------------------------------------------------
  router.delete('/delete/:id', async (req, res) => {
    try {
      if (!ObjectId.isValid(req.params.id)) {
        return res.status(404).json({ ok: false, message: 'Album not found' });
      }

      const album = await albumVault.findOne({ _id: new ObjectId(req.params.id) });
      if (!album) {
        return res.status(404).json({ ok: false, message: 'Album not found' });
      }

      await albumVault.deleteOne({ _id: album._id });
      await songVault.deleteMany({ album: album.name });

      if (album.cover) {
        fs.unlink(path.join('uploads', album.cover), () => {});
      }

      albumsDocumentCount = await albumVault.countDocuments();

      res.json({ ok: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ ok: false, message: 'Error deleting album' });
    }
  });
//------------------------------------------------------------------------------------------------------------------


// DETAIL PAGE ------------------------------------------------------------------------------------------------------
  router.get('/detail/:id', async (req,res) => {

    if (!ObjectId.isValid(req.params.id)) {
      return renderError(res,404,'Album not found','/home/1');
    }

    const album = await albumVault.findOne({ _id: new ObjectId(req.params.id) });

    if (!album) {
      return renderError(res,404,'Album not found','/home/1');
    }

    const songs = await songVault.find({album:album.name}).toArray();

    res.render('detail', { 
      album, 
      songs 
    });
  });
  
  // **********************************************VALIDATIONS****************************
    async function validateSongTitle(songVault, albumName, title, excludeId = null){
    const clean = (title ?? '').trim();

    if (clean === '') return 'Title is required';
    if(clean.length > 100) return 'Max title length is 100';

    const filter = {album: albumName, title: clean};
    if (excludeId) filter._id = {$ne: new ObjectId(excludeId)};

    const existing = await songVault.findOne(filter);
    if (existing) return 'There already exists a song with this title in this album';

    return null
  }

  router.get('/checkSongTitle', async (req, res) => {
    const excludeId = ObjectId.isValid(req.query.excludeId) ? req.query.excludeId : null;

    if (!ObjectId.isValid(req.query.albumId)) {
      return res.json({ valid: false, message: 'Album not valid'});
    }

    const album = await albumVault.findOne({ _id: new ObjectId(req.query.albumId)});
    if (!album){
      return res,json({ valid: false, message: 'Album not found'});
    }

    const error = await validateSongTitle(albumVault, album.name, req.query.title, excludeId);

    res.json({ valid: error === null, message: error ?? '' });
  });

  // *********************************************END VALIDATIONS********************************************

  //Add Song
  router.post('/processNewSong/:id', async (req, res) => {
    try{
      if (!ObjectId.isValid(req.params.id)) {
          return res.status(404).json({ ok: false, message: 'Album not found'})
      }

      const album = await albumVault.findOne({ _id: new ObjectId(req.params.id) });
      if (!album) {
        return res.status(404).json({ ok: false, message: 'Album not found'})
      }

      const { error, data } = validateSong(req.body);
         if (error) {
          return res.status(404).json({ ok: false, message: error})
      }

      const titleError =await validateSongTitle(songVault, album.name, req.body.title);
      if(titleError){
        return res.status(400).json({ ok: false, message: titleError});
      }

      const song = {
        title: data.title.trim(),
        bpm: parseInt(data.bpm),
        runtime: req.body.runtime.trim(),
        album: album.name
      };

      const result = await songVault.insertOne(song);

      res.json({ ...song, _id: result.insertedId});
    } catch (error) {
      console.error(error);
      res.status(500).json({ ok: false, message: 'Error'})
    }
  });
  
  
      //errors
        /*if (!ObjectId.isValid(req.params.id)) {
          return renderError(res, 404, 'Album not found','/home/1');
        }                                 done
  
      const album = await albumVault.findOne({ _id: new ObjectId(req.params.id) });
  
      if (!album) {
        return renderError(res, 404, 'Album not found','/home/1');
      }                              done
  
      //const { title, bpm } = req.body;
  
      const { error, data } = validateSong(req.body);
         if (error) {
          return renderError(res, 400, error, `/detail/${req.params.id}`);
        }*/
  
        //old add song res
      /*await songVault.insertOne({
          title: title.trim(),
          bpm: parseInt(bpm),
          album: album.name
      });
  
      res.redirect(`/detail/${req.params.id}`);*/
  
      //old add song
  /*router.post('/detail/:id/songs', async (req, res) => {
      console.log('POST recibido', req.params.id, req.body);

        if (!ObjectId.isValid(req.params.id)) {
          return renderError(res, 404, 'Album not found','/home/1');
        }

      const album = await albumVault.findOne({ _id: new ObjectId(req.params.id) });

      if (!album) {
        return renderError(res, 404, 'Album not found','/home/1');
      }

      const { title, bpm, runtime } = req.body;

      const { error, data } = validateSong(req.body);
        if (error) {
          return renderError(res, 400, error, `/detail/${req.params.id}`);
        }

      await songVault.insertOne({
          title: title.trim(),
          bpm: parseInt(bpm),
          runtime: runtime.trim(),
          album: album.name
      });

      res.redirect(`/detail/${req.params.id}`);
  });*/


  //Delete Song
/*  router.get('/detail/:id/songs/:songId', async (req, res) => {
      if (!ObjectId.isValid(req.params.id) || !ObjectId.isValid(req.params.songId)) {
        return renderError(res, 404, 'Song not found', `/detail/${req.params.id}`);
      }             //done

      const album = await albumVault.findOne({ _id: new ObjectId(req.params.id) });
      if (!album) {
        return renderError(res, 404, 'Album not found', `/detail/${req.params.id}`);
      }                //done

      const song = await songVault.findOne({
          _id: new ObjectId(req.params.songId),
          album: album.name
      });
      if (!song) {
        return renderError(res, 404, 'Song not found', `/detail/${req.params.id}`);
      }                //done

      res.render('confirmdeletesong', {
          song,
          albumName: album.name,
          albumId: req.params.id,
          songId: req.params.songId
      });
  });*/
  router.get('/detail/:id/songs/:songId/delete-fragment', async (req, res) =>{
    try{
    if (!ObjectId.isValid(req.params.id) || !ObjectId.isValid(req.params.songId)) {
        return res.status(404).send('Song not found');
    }

    const album = await albumVault.findOne({ _id: new ObjectId(req.params.id) });
      if (!album) {
        return res.status(404).send('Album not found');
    }

    const song = await songVault.findOne({
      _id: new ObjectId(req.params.songId),
      album: album.name
    });
    if (!song) {
      return res.status(404).send('Song not found');
    }

    res.render('deleteConfirmFragment', { song, layout: false });
    }
    catch (error) {
      console.error(error);
      res.status(500).send('Error');
    }
  })

  router.delete('/detail/:id/songs/:songId/delete', async (req, res) => {
    try{
      if (!ObjectId.isValid(req.params.songId) || !ObjectId.isValid(req.params.id)) {
        return res.status(404).json({ ok: false, message: 'Song not found' });
      }

      const album =await albumVault.findOne({ _id: new ObjectId(req.params.id) });
      if (!album) {
        return res.status(404).json({ ok: false, message: 'Album not found' });
      }

      const result = await songVault.deleteOne({
        _id: new ObjectId(req.params.songId),
        album: album.name
      })
      if (result.deletedCount === 0) {
        return res.status(404).json({ ok: false, message: 'Song not found' });
      }

      res.json({ ok: true});
    }
    catch (error) {
      console.error(error);
      res.status(500).json({ ok: false, message: 'Error deleting song' });
    }

    await songVault.deleteOne({ _id: new ObjectId(req.params.songId) });

    res.redirect(`/detail/${req.params.id}`);
  });
//------------------------------------------------------------------------------------------------------------------



// EDIT SONG PAGE ------------------------------------------------------------------------------------------------------
  router.get('/detail/:id/songs/:songId/edit', async (req, res) => {

    if (!ObjectId.isValid(req.params.songId)) {
      return renderError(res,404,'Song not found',`/detail/${req.params.id}`);
    }

    const song = await songVault.findOne({ _id: new ObjectId(req.params.songId) });

    if (!song) {
      return renderError(res,404,'Song not found',`/detail/${req.params.id}`);
    }

    let albumId = req.params.id;

    res.render('editSong', {
      albumId,
      ...song,
      songId: song._id.toString(),
      album_Id: req.params.id
    });
  });


  router.post('/detail/:id/songs/:songId/edit/confirm', async (req, res) => {
      const editUrl = `/detail/${req.params.id}/songs/${req.params.songId}/edit`;

      if (!ObjectId.isValid(req.params.id) || !ObjectId.isValid(req.params.songId)) {
          return renderError(res, 404, 'Song not found', `/detail/${req.params.id}`);
      }

      const album = await albumVault.findOne({ _id: new ObjectId(req.params.id) });
      if (!album) {
          return renderError(res, 404, 'Album not found', '/home/1');
      }

      const song = await songVault.findOne({ _id: new ObjectId(req.params.songId) });
      if (!song) {
          return renderError(res, 404, 'Song not found', `/detail/${req.params.id}`);
      }

      const { error, data } = validateSong(req.body);
      if (error) {
          return renderError(res, 400, error, editUrl);
      }

      res.render('confirmeditsong', {
          old: song,
          new: data,
          albumId: req.params.id,
          songId: req.params.songId
      });
  });


router.post('/detail/:id/songs/:songId/edit/preview', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id) || !ObjectId.isValid(req.params.songId)) {
      return res.status(400).json({ ok: false, message: 'Not valid Id' });
    }

    const album = await albumVault.findOne({ _id: new ObjectId(req.params.id) });
    if (!album) {
      return res.status(404).json({ ok: false, message: 'Album not found' });
    }

    const old = await songVault.findOne({
      _id: new ObjectId(req.params.songId),
      album: album.name
    });
    if (!old) {
      return res.status(404).json({ ok: false, message: 'Song not found' });
    }

    const { error, data } = validateSong(req.body);
    if (error) {
      return res.status(400).json({ ok: false, message: error });
    }

    const titleError = await validateSongTitle(songVault, album.name, req.body.title, req.params.songId);
    if (titleError) {
      return res.status(400).json({ ok: false, message: titleError });
    }

    const updated = {
      title: data.title.trim(),
      bpm: parseInt(data.bpm),
      runtime: req.body.runtime.trim()
    };

    res.render('confirmeditSong', {
      old,
      new: updated,
      albumId: req.params.id,
      songId: req.params.songId,
      layout: false
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, mensaje: 'Error' });
  }
});

router.put('/detail/:id/songs/:songId', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id) || !ObjectId.isValid(req.params.songId)) {
      return res.status(400).json({ ok: false, message: 'Not valid Id' });
    }

    const album = await albumVault.findOne({ _id: new ObjectId(req.params.id) });
    if (!album) {
      return res.status(404).json({ ok: false, message: 'Album not found' });
    }

    const { error, data } = validateSong(req.body);
    if (error) {
      return res.status(400).json({ ok: false, message: error });
    }

    const titleError = await validateSongTitle(songVault, album.name, req.body.title, req.params.songId);
    if (titleError) {
      return res.status(400).json({ ok: false, message: 'Song with that name already exists' });
    }

    const songId = new ObjectId(req.params.songId);

    const result = await songVault.updateOne(
      { _id: songId, album: album.name },
      {
        $set: {
          title: data.title.trim(),
          bpm: parseInt(data.bpm),
          runtime: req.body.runtime.trim()
        }
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ ok: false, message: 'Song not found' });
    }

    const updated = await songVault.findOne({ _id: songId });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, message: 'Saving error' });
  }
});
//------------------------------------------------------------------------------------------------------------------


export default router;