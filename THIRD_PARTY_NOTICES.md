# Third-party notices

`LICENSE` (Apache-2.0) covers this project's own code and documentation, not the material below.

## Data sources

Each source keeps the rights to its data. MIDB copies Bechdel Test and Unconsenting Media data daily, shows it with attribution and a link to the source's page, and never changes a source's values (`.claude/rules/authority.md`).

| Source                                                  | Used for                                                                 | Terms                                                                                                                                                                    |
| ------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Bechdel Test Movie List](https://bechdeltest.com)      | Bechdel Test ratings, and the film list (title, year, IMDb id)           | The list and ratings are licensed [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/). Comments on bechdeltest.com belong to their authors and are not used. |
| [Unconsenting Media](https://www.unconsentingmedia.org) | Sexual violence flags and descriptions                                   | No licence is published; the data is used as published, with attribution.                                                                                                |
| [Does the Dog Die](https://www.doesthedogdie.com)       | Content warnings                                                         | Fetched through its API with an API key, under its terms.                                                                                                                |
| [TMDB](https://www.themoviedb.org)                      | Titles, posters, cast and crew, popularity, from TMDB's daily id exports | This product uses the TMDB API but is not endorsed or certified by TMDB. Posters are fetched from TMDB's image server and served from MIDB's own origin.                 |

## Fonts and icons

- **Inter Tight:** [SIL Open Font License 1.1](https://openfontlicense.org), latin, latin-ext and vietnamese 600 and 700 woff2 files from the `@fontsource/inter-tight` package, copyright 2022 The Inter Project Authors, served from `static/fonts` with the license text in `static/fonts/OFL.txt`.
- **Remixicon:** [Apache-2.0](https://github.com/Remix-Design/RemixIcon/blob/master/License), bundled from the `remixicon` package.

## Avatar portraits

The files in `src/lib/components/user/avatars/portraits` are cut-paper style illustrations generated with AI (Higgsfield), each from the picture of the person listed here. Licences are as Wikimedia Commons lists them; a public domain listing can hold only in the United States. The Katherine Johnson portrait takes its skin tone from [a NASA photograph of 2015](https://commons.wikimedia.org/wiki/File:Katherine_Johnson_medal_%28cropped%29.jpeg).

The Rosalind Franklin and Agnès Varda portraits adapt CC BY-SA 4.0 pictures and are under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) themselves, not Apache-2.0. The pictures whose licence asks for a credit are credited on the site at `/resources#avatars` (`src/lib/media/utils/avatarCredits.ts`).

| Source picture                                                                                                                         | By                                                       | Licence                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------- |
| [Mary Wollstonecraft](https://commons.wikimedia.org/wiki/File:Mary_Wollstonecraft_by_John_Opie_from_the_National_Portrait_Gallery.jpg) | John Opie, c. 1797                                       | Public domain                                                   |
| [Emmeline Pankhurst](https://commons.wikimedia.org/wiki/File:Emmeline_Pankhurst,_seated_%281913%29.jpg)                                | 1913; restored by Adam Cuerden                           | Public domain                                                   |
| [Sojourner Truth](https://commons.wikimedia.org/wiki/File:Sojourner_Truth,_1870_%28cropped,_restored%29.jpg)                           | Randall Studio, c. 1870                                  | Public domain                                                   |
| [Simone de Beauvoir](https://commons.wikimedia.org/wiki/File:Simone_de_Beauvoir_in_Beijing_1955.jpg)                                   | Liu Dong'ao, 1955                                        | CC0                                                             |
| [Angela Davis](https://commons.wikimedia.org/wiki/File:Angela_Davis,_1974_%28cropped%29.jpg)                                           | Philippe Halsman, 1974                                   | Public domain                                                   |
| [Frida Kahlo](https://commons.wikimedia.org/wiki/File:Frida_Kahlo,_by_Guillermo_Kahlo.jpg)                                             | Guillermo Kahlo, 1932                                    | Public domain                                                   |
| [Marie Curie](https://commons.wikimedia.org/wiki/File:Marie_Curie_c._1920s.jpg)                                                        | Henri Manuel, c. 1920                                    | Public domain                                                   |
| [Ada Lovelace](https://commons.wikimedia.org/wiki/File:Ada_Lovelace_daguerreotype_by_Antoine_Claudet_1843_-_cropped.png)               | Antoine Claudet, c. 1843                                 | Public domain                                                   |
| [Rosalind Franklin](https://commons.wikimedia.org/wiki/File:Rosalind-franklin-in-paris_crop.jpg)                                       | CSHL, adapted by Lämpel                                  | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Katherine Johnson](https://commons.wikimedia.org/wiki/File:Katherine_Johnson_1983.jpg)                                                | NASA, 1983                                               | Public domain                                                   |
| [Grace Hopper](https://commons.wikimedia.org/wiki/File:Commodore_Grace_M._Hopper,_USN_%28covered%29_head_and_shoulders_crop.jpg)       | James S. Davis, 1984                                     | Public domain                                                   |
| [Yayoi Kusama](https://commons.wikimedia.org/wiki/File:Yayoi_Kusama_in_2005.jpg)                                                       | Muriel Guingand, 2005                                    | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)       |
| [Georgia O'Keeffe](https://commons.wikimedia.org/wiki/File:Georgia_O%27Keeffe_MET_DP230868.jpg)                                        | Alfred Stieglitz, 1932                                   | CC0                                                             |
| [Agnès Varda](https://commons.wikimedia.org/wiki/File:Agn%C3%A8s_Varda_%28Berlinale_2019%29_%28cropped%29.jpg)                         | Martin Kraft (photo.martinkraft.com), 2019               | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Nina Simone](https://commons.wikimedia.org/wiki/File:Nina_Simone_1965_-_restoration1.jpg)                                             | Ron Kroon for Anefo, 1965; restored by Bammesk           | CC0                                                             |
| [Virginia Woolf](https://commons.wikimedia.org/wiki/File:George_Charles_Beresford_-_Virginia_Woolf_in_1902_-_Restoration.jpg)          | George Charles Beresford, 1902; restored by Adam Cuerden | Public domain                                                   |
| [Maya Angelou](https://commons.wikimedia.org/wiki/File:Portrait_photograph_of_Maya_Angelou,_c._1974.webp)                              | unknown, published in The Times (San Mateo), 1974        | Public domain in the United States                              |
| [Audre Lorde](https://commons.wikimedia.org/wiki/File:Audre_Lorde,_1970%E2%80%931978.jpg)                                              | Eric Stephen Jacobs, 1970–1978                           | Public domain                                                   |
| [Malala Yousafzai](https://commons.wikimedia.org/wiki/File:Malala_Yousafzai_2023_portrait_2x3.jpg)                                     | flowcomm, 2023                                           | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)       |
| [Ruth Bader Ginsburg](https://commons.wikimedia.org/wiki/File:Ruth_Bader_Ginsburg_2016_portrait.jpg)                                   | Steve Petteway, Supreme Court of the United States, 2016 | Public domain                                                   |

## Sign-in

[Better Auth](https://www.better-auth.com) (`better-auth`, `@better-auth/passkey`, MIT) runs the accounts, sessions and passkeys inside MIDB's own Worker and database, and keeps its own licence. Google and Discord are used for sign-in only where a reader chooses them, under their terms; Cloudflare Turnstile guards creating an account with a passkey.

## Hosting

The site runs on [Cloudflare Workers](https://workers.cloudflare.com), under Cloudflare's terms. Wrangler and `@sveltejs/adapter-cloudflare` build and run it locally and keep their own licences.

[Anthropic](https://www.anthropic.com) (the Claude API) checks new and edited comments. MIDB sends it the comment text, the title's name and, for a reply, the comment it answers, never the author's email or account, under Anthropic's terms. The client is `@anthropic-ai/sdk` (Apache-2.0).

## Dependencies

Package dependencies keep their own licences, in each package under `node_modules/`.
