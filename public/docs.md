# aaajiao.md API

Read the works archive of the artist aaajiao (徐文恺, Xu Wenkai) as JSON, Markdown or raw bytes. The API is public and read-only: there is no key, no sign-in and nothing to pay.

Base URL: `https://aaajiao.md`

The same description for machines: [openapi.json](https://aaajiao.md/openapi.json) (OpenAPI 3.1).

## Quick start

Get one work:

```bash
curl https://aaajiao.md/api/works/guard-i
```

Get the works finished in 2019, as Markdown:

```bash
curl -H "Accept: text/markdown" "https://aaajiao.md/api/works?year=2019"
```

List the titles of all installations:

```js
const response = await fetch('https://aaajiao.md/api/works?type=Installation')
const works = await response.json()
console.log(works.map((work) => `${work.year} ${work.title}`))
```

## Endpoints

| Request | Returns |
| --- | --- |
| `GET /api/works` | every work, more than 300,000 characters |
| `GET /api/works?year=2019` | the works finished in 2019, at most about 30,000 characters a year |
| `GET /api/works?type=Installation` | the works of one type; the whole value has to match, upper or lower case |
| `GET /api/works/{slug}` | one work |
| `GET /llms-full.txt` | every work in one Markdown file |
| `GET /api` | a short index of the API, as JSON |

`year` and `type` can be combined. The year is the one a work was finished in: a work of `2017-2019` is found under 2019 only. A filter that matches nothing returns an empty list.

The slug is the last part of the work's `url`, in lower case: `https://eventstructure.com/Guard-I` is `guard-i`. The [homepage](https://aaajiao.md/) lists every work by year, with its slug.

If you can only read a page up to a certain length, ask for one year or one work at a time.

## Formats

The `Accept` header chooses the format of `/api/works` and `/api/works/{slug}`:

| `Accept` | Format |
| --- | --- |
| `application/json`, or no preference | JSON |
| `text/markdown` | Markdown with YAML front matter |
| `application/octet-stream` | the JSON as raw UTF-8 bytes |

## A work

```json
{
  "url": "https://eventstructure.com/Unzip",
  "title": "Unzip",
  "title_cn": "",
  "year": "2022-2023",
  "type": "Crypto Art",
  "materials": "zip file",
  "size": "",
  "duration": "",
  "credits": "Minted: 01 February 2023; …",
  "description_en": "aaajiao’s “Unzip” is a 88 zip sub-package file. …",
  "description_cn": "",
  "images": ["https://payload.cargocollective.com/1/0/8955/14430004/unzip-aaajiao_2110.png"],
  "high_res_images": ["https://payload.cargocollective.com/1/0/8955/14430004/unzip-aaajiao_2110.png"],
  "video_link": "https://player.vimeo.com/video/795218230?h=45fbe8a6fe",
  "source": "hybrid_layer2"
}
```

Every field is always there. One without a value is an empty string or an empty list. `high_res_images` repeats `images`, and `source` says how the record was collected.

## Errors

Errors are JSON with an `error` field. A 404 is Markdown if you ask for `text/markdown`.

| Status | Meaning |
| --- | --- |
| `404` | no work has this slug, or there is nothing at this address |
| `500` | the works could not be read; try again later |

```json
{
  "error": "No work has this slug.",
  "documentation": "https://aaajiao.md/docs.md"
}
```

## Limits and caching

The API sets no limit on the number of requests, so its responses carry no rate-limit headers. They are cached for five minutes, and asking more often returns the same data.

## Versions

The version is in `info.version` of [openapi.json](https://aaajiao.md/openapi.json). It is not part of the addresses.

- New fields, parameters and endpoints can be added at any time. Ignore the ones you do not know.
- A field or an endpoint that exists keeps its name and meaning. If one ever has to change in a way that breaks clients, the new form gets a new address, and the old one keeps answering for a time with the `Deprecation` and `Sunset` headers, which say when it ends.

## Use of the content

Every response carries `Content-Signal: ai-input=yes, ai-train=yes, search=yes`: the content may be used for search, as input for AI and for training.

## More

- [llms.txt](https://aaajiao.md/llms.txt): the site index, with the agent skill, interviews and documents
- [API catalog](https://aaajiao.md/.well-known/api-catalog): the same endpoints as an RFC 9727 catalog
- [Source of the site](https://github.com/aaajiao/aaajiao.md) and [of the data](https://github.com/aaajiao/aaajiao_scraper)
