// Usage: node scripts/upload-youtube.mjs 002
// Needs env: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN (see SETUP.md)
import fs from 'node:fs';
import {google} from 'googleapis';
const id = process.argv[2];
const ep = JSON.parse(fs.readFileSync(`episodes/${id}.json`, 'utf8'));
const auth = new google.auth.OAuth2(process.env.YT_CLIENT_ID, process.env.YT_CLIENT_SECRET);
auth.setCredentials({refresh_token: process.env.YT_REFRESH_TOKEN});
const yt = google.youtube({version: 'v3', auth});
const res = await yt.videos.insert({
  part: ['snippet', 'status'],
  requestBody: {
    snippet: {title: ep.title.slice(0, 100), description: ep.description, tags: ep.tags, categoryId: '1'},
    status: {
      privacyStatus: process.env.YT_PRIVACY || 'public',
      selfDeclaredMadeForKids: false,
      containsSyntheticMedia: false,
    },
  },
  media: {body: fs.createReadStream(`out/${id}.mp4`)},
});
const posted = fs.existsSync('posted.json') ? JSON.parse(fs.readFileSync('posted.json', 'utf8')) : [];
posted.push({id, youtube: res.data.id, date: new Date().toISOString()});
fs.writeFileSync('posted.json', JSON.stringify(posted, null, 2) + '\n');
console.log(`uploaded https://youtube.com/shorts/${res.data.id}`);
