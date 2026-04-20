import axios from "axios";

export default axios.create({
  baseURL: `https://${import.meta.env.VITE_RAPIDAPI_HOST}`,

  headers: {
    "x-rapidapi-key": import.meta.env.VITE_RAPIDAPI_KEY,
    "x-rapidapi-host": import.meta.env.VITE_RAPIDAPI_HOST,
  },

  params: {
    key: import.meta.env.VITE_RAWG_KEY,
  },
});
