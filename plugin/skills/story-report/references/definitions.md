# Definitions

The report explains the words that come back often. The terms live in one data file, `src/content/glossary-terms.ts`, and appear in two places.

- **The page "Definitions"** (`#/definitions`) lists the terms in alphabetical order, in two groups: business words and technical words. The title of the business group comes from `report.businessWordsTitle`. `#/definitions/<id>` scrolls to one term.
- **Inside the text.** The first place of a term on a page gets a dotted underline. A hover or a click shows the definition in a small box, with a link to the page. A place where the text explains the term in brackets right after it gets no underline.

## A term

```ts
{
  id: "lead-time",                  // lower case with hyphens, used in links
  term: "Lead time",                 // as the reader sees it
  also: ["lead times"],              // other forms in the text: plural, short form
  group: "business",                 // "business" or "technical"
  definition: "The time from the order to the delivery. The client measures it in working days.",
  source: { where: "interview", name: "Planner" },   // for a business term
}
```

- Write the definition in one or two plain sentences. Start with what the thing is.
- A business word gets the meaning that the client gives it. Take it from an interview or a project page, and name the source.
- A general technical term needs no source.
- No names of people.

## How the marking works

- The shared blocks mark terms by themselves: prose, callouts, cards, table cells (not the first cell of a row), figure labels and the thread box. A chapter file needs no extra work.
- A term is found by its `term` and by the forms in `also`. Only whole words count. A short form in capitals, such as API, must match with the same capitals.
- Never marked: headings, the first cell of a table row, quotes, links and buttons, link cards, diagrams, placeholders, and the definitions page itself.

## False matches

A phrase that looks like a term but means something else goes into the list `NOT_A_TERM` in `src/content/glossary.ts`. Example: with the term "flow", the verb in "data flows to the store" is not that term. Another example is a product name that starts with a term. After the content is written, read each page with the working view off and look for marks that do not fit.

## Comments

The reviewer can comment on the text of a definition box: hover the term in comment mode, move into the box and click the text. The comment points to `glossary-terms.ts`. A change there changes the definitions page and every box.
