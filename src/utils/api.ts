export const getGithubUsername = () =>
    import.meta.env.VITE_GITHUB_USERNAME?.trim() || "EndofTimeWorks";
