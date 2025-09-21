# STRK Transfer Analyzer 🚀

Advanced tool for analyzing outbound STRK token transfers on Starknet blockchain.

## Features ✨

- **Real-time Transfer Analysis**: Fetch and analyze all outbound STRK transfers from a specified address
- **Recipient Analytics**: View detailed statistics for each recipient
- **Advanced Filtering & Sorting**: Search, sort, and paginate through results
- **Export Functionality**: Download data as CSV for further analysis
- **Transfer Details**: View individual transfer transactions with explorer links
- **Responsive Design**: Works seamlessly on desktop and mobile devices

## Tech Stack 🛠

- **React 18** with TypeScript
- **Vite** for fast development and optimized builds
- **Tailwind CSS** for styling
- **Lucide React** for icons
- **Starknet RPC** for blockchain data

## Installation 📦

### Prerequisites

- Node.js >= 16.0.0
- npm >= 8.0.0

### Setup

1. Clone the repository:
```bash
git clone [your-repo-url]
cd strk-transfer-analyzer
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment (optional):
```bash
cp .env.example .env
# Edit .env with your preferred RPC URL
```

4. Start development server:
```bash
npm run dev
```
The application will open automatically at http://localhost:5173

## Configuration ⚙️

### Environment Variables
Create a `.env` file based on `.env.example`:
```env
# Starknet RPC URL (optional - defaults to public endpoint)
VITE_STARKNET_RPC_URL=https://starknet-mainnet.public.blastapi.io
```

### Source Address
To analyze transfers from a different address, modify `SOURCE_ADDRESS` in `src/config.ts`:
```ts
SOURCE_ADDRESS: '0x05a7a86d6113c8860f90f96ea1c8e70a747333feabb40b0584c3936fa6f86717'
```

## Scripts 📜

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm run preview` - Preview production build locally
- `npm run lint` - Run ESLint
- `npm run type-check` - Check TypeScript types

## Project Structure 📁
```
strk-transfer-analyzer/
├── src/
│   ├── types/
│   │   └── index.ts      # TypeScript type definitions
│   ├── App.tsx           # Main application component
│   ├── main.tsx          # Application entry point
│   ├── index.css         # Global styles and Tailwind
│   └── config.ts         # Configuration and constants
├── public/               # Static assets
├── index.html            # HTML template
├── vite.config.ts        # Vite configuration
├── tailwind.config.js    # Tailwind CSS configuration
├── tsconfig.json         # TypeScript configuration
└── package.json          # Project dependencies
```

## License 📄
MIT License

## Support 💬
For issues and questions, open an issue on GitHub.

---

## 🚀 **INSTRUKCJA INSTALACJI (PL):**

1. **Utwórz nowy folder projektu:**
```bash
mkdir strk-transfer-analyzer
cd strk-transfer-analyzer
```

2. **Skopiuj wszystkie pliki powyżej do odpowiednich lokalizacji**

3. **Utwórz strukturę folderów:**
```bash
mkdir -p src/types public
```

4. **Zainstaluj zależności:**
```bash
npm install
```

5. **Uruchom aplikację:**
```bash
npm run dev
```
