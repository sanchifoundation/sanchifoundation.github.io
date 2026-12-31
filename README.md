# Sanchi Foundation website

A Jekyll site that GitHub Pages builds by itself. There is nothing to install to edit it: change a file on GitHub and the site updates in a minute or two.

## Add a recording

Create a file in `_recordings/` named `2027-01-15-short-name.html`:

```
---
title: "Title in English"
title_kn: "ಕನ್ನಡ ಶೀರ್ಷಿಕೆ"
youtube: "11-character video id"
form: "Theatre"
series: "Ninasam Tirugata"
year: 2027
date: "2027-01-15"
permalink: "/short-name/"
---
<p>Credits and notes.</p>
```

- `form` is one of the names in `_data/forms.yml`. It puts the recording in the right section, and Theatre songs, Music, Talamaddale and Talks also play on Sanchi Radio. Every listed recording plays on Sanchi TV.
- `series` and `year` are optional. `year` is the year of the event.
- `listed: false` keeps a page at its address but out of the library. It is used where the old site had two posts for one video.

New uploads are added for you every Monday from the channel's feed (`.github/workflows/new-videos.yml`). The art form, series and year are guessed from the video's title and description, so look at each new file and correct it. To run it by hand: `python3 scripts/new_videos.py`.

- `uploaded` is the date the video went on YouTube. The yearly reports count these.

## Two languages

The site opens in Kannada. The button in the header switches to English and the choice is remembered on that device (`sanchi-lang`). Both languages are in the same page at the same address, so write both whenever you change a text:

- Text in a page: `<span class="kn">ಕನ್ನಡ</span><span class="en">English</span>`, or the same classes on whole paragraphs. Text without either class shows in both.
- Labels, menu options and messages in `site.js`: one text with the Kannada first, `"ಕನ್ನಡ · English"`.
- In the lines at the top of a page, `title_kn` is the Kannada title and `description` is written in Kannada. Reports also have `missing_kn` and `short_kn`.
- Kannada names for series and project groups are in `_data/names.yml`. A recording without `title_kn` shows its English title.

## Yearly reports

Each year is a file in `_reports/`. Replace the text, delete lines from `missing` and `missing_kn` as they are supplied, and set `status` to one of the keys in `_data/report_status.yml`. For a new year, copy the last file and raise `order` by one. `year_from: 2026` lists what the channel published from April 2026 to March 2027.

## Media coverage

The page `/media/` lists `_data/coverage.yml`. Copy an entry, change it, and keep the newest first within its group. Add only what has a public link.

## Other pages

Pages are the `.html` files in the main folder. Projects are in `_projects/`. Portal links are in `_data/portals.yml`. "Other ways to help" is in `_includes/ways.html` and shows on `/support-us/`, `/fund/` and `/sponsors/`. The work shown on `/fund/` is in `_data/initiatives.yml`; its Donate buttons all lead to `/support-us/`, so payment changes are made only there and in `_config.yml`. Email, phone, social links and Razorpay button ids are in `_config.yml`.

## Check before a large change

```
jekyll build && python3 scripts/check.py
```

## Moving sanchifoundation.org here

The site is served at `sanchifoundation.org`, set by the `CNAME` file and `url` in `_config.yml`; DNS is in Cloudflare. Old page addresses are kept, so existing links continue to work. Links must stay at the root of a domain, so do not serve the site from a subfolder.
