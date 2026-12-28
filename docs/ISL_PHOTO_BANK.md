# Indian Sign Language photo quiz
The quiz engine is present; the distribution manifest intentionally contains zero photographs until a qualified ISL reviewer confirms the actual A–Z signs. Do not use AI-generated hands, ASL substitutes, or incorrectly labelled signs. Existing ISLRTC video practice remains available.
 
Candidate source: [RealSign Indian Sign Language Dataset](https://github.com/RealSign62/RealSign-Indian-Sign-Language-Dataset), CC0-1.0 per repository license, pinned revision `17c51dcc158b7b6359b7c6667edc51c7f148f3f4`. Dataset.zip is a Git LFS object of 656,689,688 bytes; the archive itself has not been downloaded or reviewed in this session. The importer verifies the pinned archive hash and copies only reviewed, selected images. Confirm source provenance and participant permissions before publishing.

1. Download the actual LFS Dataset.zip from the pinned repository revision (not the LFS pointer).
2. Have an ISL educator choose one accurate, clear, privacy-appropriate photo for each English alphabet letter. Create a JSON object mapping each uppercase letter A–Z to its exact ZIP entry filename (including directories).
3. Install Pillow in a local Python environment and run `python scripts/import_isl_bank.py Dataset.zip reviewed-letters.json`. The importer rejects invalid files and incomplete selections; it does not validate sign meanings.
4. Review the photographs, manifest and source/license records; commit only the 26 selected photos and manifest, not the full dataset. Run the app and check every question with the reviewer.

The web UI only enables scoring once a complete manifest is present. No photo-based quiz functionality is represented as fully available before this gate.
