// Run ONCE on your own computer: node scripts/get-youtube-token.mjs CLIENT_ID CLIENT_SECRET
// Opens a Google login link; paste the code back; prints your refresh token.
import readline from 'node:readline/promises';
import {google} from 'googleapis';
const [id, secret] = process.argv.slice(2);
const auth = new google.auth.OAuth2(id, secret, 'http://localhost');
console.log('Open this link, log in with the channel account, approve:\n');
console.log(auth.generateAuthUrl({access_type: 'offline', prompt: 'consent', scope: ['https://www.googleapis.com/auth/youtube.upload']}));
const rl = readline.createInterface({input: process.stdin, output: process.stdout});
const url = await rl.question('\nYou will land on a "localhost" page that fails to load. Paste its full URL here: ');
const code = new URL(url).searchParams.get('code');
const {tokens} = await auth.getToken(code);
console.log('\nYT_REFRESH_TOKEN =', tokens.refresh_token);
rl.close();
