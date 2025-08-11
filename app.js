const Jimp = require('jimp');
const inquirer = require('inquirer');
const fs = require('fs').promises;
const path = require('path');

const fileExists = async (filepath) => {
  try {
    await fs.access(filepath);
    return true;
  } catch {
    return false;
  }
};

const addTextWatermarkToImage = async function(inputFile, outputFile, text) {
  try {
    const image = await Jimp.read(inputFile);
    const font = await Jimp.loadFont(Jimp.FONT_SANS_32_BLACK);
    const textData = {
      text,
      alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER,
      alignmentY: Jimp.VERTICAL_ALIGN_MIDDLE,
    };

    image.print(font, 0, 0, textData, image.getWidth(), image.getHeight());
    await image.quality(100).writeAsync(outputFile);
    console.log(`Zapisano obraz z tekstem: ${outputFile}`);
    console.log('Operacja zakończona sukcesem!');
    startApp();
  } catch {
    console.log('Something went wrong... Try again!');
    startApp();
  }
};

const addImageWatermarkToImage = async function(inputFile, outputFile, watermarkFile) {
  try {
    const image = await Jimp.read(inputFile);
    const watermark = await Jimp.read(watermarkFile);

    const scaleFactor = (image.getWidth() * 0.2) / watermark.getWidth();
    watermark.scale(scaleFactor);

    const x = image.getWidth() / 2 - watermark.getWidth() / 2;
    const y = image.getHeight() / 2 - watermark.getHeight() / 2;

    image.composite(watermark, x, y, {
      mode: Jimp.BLEND_SOURCE_OVER,
      opacitySource: 0.5,
    });

    await image.quality(100).writeAsync(outputFile);
    console.log(`Zapisano obraz z grafiką: ${outputFile}`);
    console.log('Operacja zakończona sukcesem!');
    startApp();
  } catch {
    console.log('Something went wrong... Try again!');
    startApp();
  }
};

const startApp = async () => {
  const answer = await inquirer.prompt([{
    name: 'start',
    message: 'Hi! Welcome to "Watermark manager". Copy your image files to `/img` folder. Then you\'ll be able to use them in the app. Are you ready?',
    type: 'confirm'
  }]);

  if (!answer.start) {
    console.log('Bye!');
    process.exit();
  }

  const options = await inquirer.prompt([{
    name: 'inputImage',
    type: 'input',
    message: 'What file do you want to mark?',
    default: 'test.jpg',
  }, {
    name: 'watermarkType',
    type: 'list',
    choices: ['Text watermark', 'Image watermark'],
  }]);

  const inputPath = path.join(__dirname, 'img', options.inputImage);

  if (!(await fileExists(inputPath))) {
    console.log(`Plik ${options.inputImage} nie istnieje w folderze /img. Proszę sprawdź nazwę i spróbuj ponownie.`);
    process.exit(1);
  }

  if (options.watermarkType === 'Text watermark') {
    const text = await inquirer.prompt([{
      name: 'value',
      type: 'input',
      message: 'Type your watermark text:',
    }]);
    options.watermarkText = text.value;

    await addTextWatermarkToImage(
      inputPath,
      path.join(__dirname, 'img', 'test-with-text.jpg'),
      options.watermarkText
    );
  } else {
    const image = await inquirer.prompt([{
      name: 'filename',
      type: 'input',
      message: 'Type your watermark file name:',
      default: 'logo.png',
    }]);
    options.watermarkImage = image.filename;

    const watermarkPath = path.join(__dirname, 'img', options.watermarkImage);

    if (!(await fileExists(watermarkPath))) {
      console.log(`Plik znaku wodnego ${options.watermarkImage} nie istnieje w folderze /img.`);
      process.exit(1);
    }

    await addImageWatermarkToImage(
      inputPath,
      path.join(__dirname, 'img', 'test-with-logo.jpg'),
      watermarkPath
    );
  }
};

startApp();
