
document.addEventListener("DOMContentLoaded", () => {
  const imageFile = document.getElementById("imageFile");
  const dropArea = document.getElementById("dropArea");
  const preview = document.getElementById("preview");
  const previewImage = document.getElementById("previewImage");
  const imageInfo = document.getElementById("imageInfo");

  const widthInput = document.getElementById("width");
  const heightInput = document.getElementById("height");
  const unitInput = document.getElementById("unit");
  const formatInput = document.getElementById("format");
  const qualityInput = document.getElementById("quality");
  const qualityValue = document.getElementById("qualityValue");
  const maintainRatio = document.getElementById("maintainRatio");

  const resizeButton = document.getElementById("resizeButton");
  const result = document.getElementById("result");
  const resultInfo = document.getElementById("resultInfo");
  const download = document.getElementById("download");
  const removeImage = document.getElementById("removeImage");

  let originalImage = null;
  let originalWidth = 0;
  let originalHeight = 0;
  let aspectRatio = 1;
  let previewURL = null;
  let downloadURL = null;

  const DPI = 96;

  function clearDownload() {
    if (downloadURL) {
      URL.revokeObjectURL(downloadURL);
      downloadURL = null;
    }

    download.removeAttribute("href");
  }

  function clearPreview() {
    if (previewURL) {
      URL.revokeObjectURL(previewURL);
      previewURL = null;
    }
  }

  function showMessage(message) {
    result.hidden = false;
    resultInfo.textContent = message;
  }

  function getPixelValue(value) {
    const number = Number(value);

    if (!Number.isFinite(number) || number <= 0) {
      return 0;
    }

    if (unitInput.value === "in") {
      return Math.round(number * DPI);
    }

    if (unitInput.value === "cm") {
      return Math.round((number / 2.54) * DPI);
    }

    return Math.round(number);
  }

  function pixelsToUnit(value) {
    if (unitInput.value === "in") {
      return (value / DPI).toFixed(2);
    }

    if (unitInput.value === "cm") {
      return ((value / DPI) * 2.54).toFixed(2);
    }

    return String(value);
  }

  function updatePreview() {
    if (!originalImage) return;

    clearPreview();

    previewURL = URL.createObjectURL(
      imageFile.files[0]
    );

    previewImage.src = previewURL;

    preview.hidden = false;

    imageInfo.textContent =
      `Original size: ${originalWidth} × ${originalHeight} pixels`;
  }

  function loadImage(file) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file.");
      return;
    }

    clearDownload();
    clearPreview();

    result.hidden = true;

    const image = new Image();
    const temporaryURL = URL.createObjectURL(file);

    image.onload = () => {
      originalImage = image;
      originalWidth = image.naturalWidth;
      originalHeight = image.naturalHeight;
      aspectRatio = originalWidth / originalHeight;

      widthInput.value = pixelsToUnit(originalWidth);
      heightInput.value = pixelsToUnit(originalHeight);

      updatePreview();

      URL.revokeObjectURL(temporaryURL);
    };

    image.onerror = () => {
      URL.revokeObjectURL(temporaryURL);
      alert("Unable to load this image. Please try another file.");
    };

    image.src = temporaryURL;
  }

  imageFile.addEventListener("change", (event) => {
    const file = event.target.files[0];
    loadImage(file);
  });

  dropArea.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropArea.classList.add("dragover");
  });

  dropArea.addEventListener("dragleave", () => {
    dropArea.classList.remove("dragover");
  });

  dropArea.addEventListener("drop", (event) => {
    event.preventDefault();
    dropArea.classList.remove("dragover");

    const file = event.dataTransfer.files[0];

    if (!file) return;

    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);
    imageFile.files = dataTransfer.files;

    loadImage(file);
  });

  widthInput.addEventListener("input", () => {
    if (!originalImage || !maintainRatio.checked) return;

    const width = getPixelValue(widthInput.value);

    if (width > 0) {
      heightInput.value = pixelsToUnit(
        Math.round(width / aspectRatio)
      );
    }
  });

  heightInput.addEventListener("input", () => {
    if (!originalImage || !maintainRatio.checked) return;

    const height = getPixelValue(heightInput.value);

    if (height > 0) {
      widthInput.value = pixelsToUnit(
        Math.round(height * aspectRatio)
      );
    }
  });

  unitInput.addEventListener("change", () => {
    if (!originalImage) return;

    const width = getPixelValue(widthInput.value);
    const height = getPixelValue(heightInput.value);

    widthInput.value = pixelsToUnit(width);
    heightInput.value = pixelsToUnit(height);
  });

  maintainRatio.addEventListener("change", () => {
    if (!originalImage || !maintainRatio.checked) return;

    const width = getPixelValue(widthInput.value);

    if (width > 0) {
      heightInput.value = pixelsToUnit(
        Math.round(width / aspectRatio)
      );
    }
  });

  qualityInput.addEventListener("input", () => {
    qualityValue.textContent = `${qualityInput.value}%`;
  });

  resizeButton.addEventListener("click", () => {
    if (!originalImage) {
      alert("Please upload an image first.");
      return;
    }

    const targetWidth = getPixelValue(widthInput.value);
    const targetHeight = getPixelValue(heightInput.value);

    if (
      !Number.isSafeInteger(targetWidth) ||
      !Number.isSafeInteger(targetHeight) ||
      targetWidth < 1 ||
      targetHeight < 1
    ) {
      alert("Please enter valid width and height values.");
      return;
    }

    if (targetWidth > 12000 || targetHeight > 12000) {
      alert("Please choose dimensions of 12000 pixels or less.");
      return;
    }

    if (targetWidth * targetHeight > 40000000) {
      alert("The requested image is too large. Please reduce its dimensions.");
      return;
    }

    resizeButton.disabled = true;
    resizeButton.textContent = "Resizing your image...";

    clearDownload();

    try {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Canvas is not supported by this browser.");
      }

      canvas.width = targetWidth;
      canvas.height = targetHeight;

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";

      context.drawImage(
        originalImage,
        0,
        0,
        targetWidth,
        targetHeight
      );

      const format = formatInput.value;
      const quality = Number(qualityInput.value) / 100;

      canvas.toBlob((blob) => {
        if (!blob) {
          showMessage("Could not create the resized image. Try another format.");
          resizeButton.disabled = false;
          resizeButton.innerHTML = 'Resize My Image <span>→</span>';
          return;
        }

        downloadURL = URL.createObjectURL(blob);

        const extension =
          format === "image/png" ? "png" :
          format === "image/webp" ? "webp" : "jpg";

        download.href = downloadURL;
        download.download = `mytoolsbench-resized.${extension}`;

        resultInfo.textContent =
          `New dimensions: ${targetWidth} × ${targetHeight} pixels. File size: ${(blob.size / 1024).toFixed(1)} KB.`;

        result.hidden = false;

        resizeButton.disabled = false;
        resizeButton.innerHTML = 'Resize My Image <span>→</span>';

        canvas.width = 0;
        canvas.height = 0;
      }, format, quality);

    } catch (error) {
      console.error("Resize error:", error);
      alert("Something went wrong while resizing. Please try again.");

      resizeButton.disabled = false;
      resizeButton.innerHTML = 'Resize My Image <span>→</span>';
    }
  });

  removeImage.addEventListener("click", () => {
    originalImage = null;
    originalWidth = 0;
    originalHeight = 0;

    imageFile.value = "";
    widthInput.value = "";
    heightInput.value = "";

    clearPreview();
    clearDownload();

    previewImage.removeAttribute("src");
    preview.hidden = true;
    result.hidden = true;
  });

  window.addEventListener("beforeunload", () => {
    clearPreview();
    clearDownload();
  });
});
