import gridfsService, {
  uploadImageToGridFS,
  getImageStreamById,
  deleteImageFromGridFS,
  imageExistsInGridFS,
  getGridFSBucket,
} from './gridfs.js';

export {
  uploadImageToGridFS,
  getImageStreamById,
  deleteImageFromGridFS,
  imageExistsInGridFS,
  getGridFSBucket,
};

export default gridfsService;
