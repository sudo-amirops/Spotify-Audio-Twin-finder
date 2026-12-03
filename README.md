<div align="center">
  <h1>Twin Match</h1>
  <p>Find the listener Spotify Wrapped paired you with.</p>
  <p><strong><a href="#run-locally">Run locally</a></strong> · <a href="#how-matching-works">How matching works</a></p>
  <img src="docs/images/image.png" width="820" alt="Twin Match with iridescent records, rainbow smoke, and a recent activity panel showing 63 new searches.">
  <p><sub>Activity shown is from the time of capture.</sub></p>
</div>

## How matching works

1. Enter the clues from your Wrapped card and a few details about yourself.
2. Twin Match checks whether your clues describe another listener and whether theirs describe you. A shared song or matching details from both cards can strengthen a candidate.
3. If you both choose **Connect**, you can see screenshots you chose to share and exchange contact handles if you both provided one.

**Try the smoke effect.** Move your cursor through the side margins on desktop. On mobile, tap **Twin Match** to open the touch playground.

## Run locally

Requires Git and Python 3.11 or newer. The app uses the Python standard library and SQLite.

```sh
git clone https://github.com/sudo-amirops/twin-match.git
cd twin-match
python twin_match.py
```

Open http://127.0.0.1:3000. The app creates a fresh local database in `data/`. To try the matching flow with fictional profiles, run `python demo.py` and open http://127.0.0.1:3003/demo.

## Credits

- [Lightswind UI Smokey Cursor](https://lightswind.com/components/smokey-cursor), adapted from the MIT-licensed renderer. The original notice is included in `public/smokey-fluid.js`.
- [GeoNames cities5000](https://www.geonames.org/export/), CC BY 4.0, reduced to place names grouped by country.
- [Flagpedia](https://flagpedia.net/download/icons) country flag artwork.
- [ListenBrainz](https://listenbrainz.readthedocs.io/en/latest/users/api/statistics.html) for the bundled artist-name snapshot. Live catalog suggestions use the iTunes Search API.

Twin Match is independent of Spotify.

<img src="docs/images/smoke-divider.png" width="1100" alt="">
