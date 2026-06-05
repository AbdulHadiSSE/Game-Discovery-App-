import genres from "../data/genres";

const useGenres = () => ({ data: genres, isloading: false, error: null });

export default useGenres;
