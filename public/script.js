document.addEventListener('DOMContentLoaded', () => {
    const personImageUpload = document.getElementById('person-image');
    const clothingImageUpload = document.getElementById('clothing-image');
    const generateBtn = document.getElementById('generate-btn');
    const personPreview = document.getElementById('person-preview');
    const clothingPreview = document.getElementById('clothing-preview');
    const resultPreview = document.getElementById('result-preview');
    const statusMessage = document.getElementById('status-message');
    const loadingSpinner = document.getElementById('loading-spinner');
    const personUploadArea = document.getElementById('person-upload-area');
    const clothingUploadArea = document.getElementById('clothing-upload-area');

    // Handle file upload previews
    function handleFileUpload(file, previewElement, uploadArea) {
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                previewElement.src = e.target.result;
                previewElement.parentElement.style.display = 'block';
                uploadArea.querySelector('p').style.display = 'none';
            };
            reader.readAsDataURL(file);
        }
    }

    // Person image upload
    personImageUpload.addEventListener('change', (e) => {
        handleFileUpload(e.target.files[0], personPreview, personUploadArea);
    });

    // Clothing image upload
    clothingImageUpload.addEventListener('change', (e) => {
        handleFileUpload(e.target.files[0], clothingPreview, clothingUploadArea);
    });

    // Handle generate button click
    generateBtn.addEventListener('click', async () => {
        if (!personImageUpload.files[0] || !clothingImageUpload.files[0]) {
            showStatus('Please select both person and clothing images', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('personImage', personImageUpload.files[0]);
        formData.append('clothingImage', clothingImageUpload.files[0]);

        try {
            generateBtn.disabled = true;
            loadingSpinner.style.display = 'block';
            showStatus('Generating virtual try-on...', 'info');

            const response = await fetch('/generate', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (response.ok) {
                if (data.image) {
                    resultPreview.src = `data:image/png;base64,${data.image}`;
                    showStatus('Virtual try-on generated successfully!', 'success');
                } else {
                    showStatus('No image was generated', 'error');
                }
            } else {
                showStatus(data.error || 'Failed to generate virtual try-on', 'error');
            }
        } catch (error) {
            showStatus('An error occurred while generating the virtual try-on', 'error');
            console.error('Error:', error);
        } finally {
            generateBtn.disabled = false;
            loadingSpinner.style.display = 'none';
        }
    });

    function showStatus(message, type) {
        statusMessage.textContent = message;
        statusMessage.className = `status-message ${type}`;
    }
}); 