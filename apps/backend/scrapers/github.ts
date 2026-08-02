import axios from "axios";
import { HttpsProxyAgent } from "https-proxy-agent";

const httpsAgent = new HttpsProxyAgent(process.env.PROXY_URL!);

export async function scrapeGithub(username: string) {
    const userRepos = await axios.request({url: `https://api.github.com/users/${username}/repos`, httpsAgent});

    if (!Array.isArray(userRepos.data)) {
        console.error("Unexpected GitHub API response (not an array):", userRepos.data);
        throw new Error(`GitHub API returned an unexpected response for user "${username}"`);
    }

    return userRepos.data.map((x: any) => ({
        description: x.description,
        name: x.name,
        fullName: x.full_name,
        starCount: x.stargazers_count
    }))

}