# PDF Converter Auth and History Implementation TODO

## Backend Setup
- [x] Install backend dependencies (mongoose, bcryptjs, jsonwebtoken)
- [x] Install frontend dependencies (react-router-dom)
- [x] Create backend/.env with MONGO_URI and JWT_SECRET
- [x] Create backend/models/User.js
- [x] Create backend/models/History.js
- [x] Create backend/middleware/auth.js
- [x] Update backend/server.js: add DB connection, auth routes, protect PDF endpoint, save history

## Frontend Setup
- [x] Create src/context/AuthContext.js
- [x] Create src/components/Login.js
- [x] Create src/components/Register.js
- [x] Create src/components/History.js
- [x] Update src/App.js for routing
- [x] Update src/components/PdfConverter.js for auth integration

## Testing
- [ ] Test register/login flow
- [ ] Test PDF generation with auth and history saving
- [ ] Test history display
- [ ] Verify no breaking changes
