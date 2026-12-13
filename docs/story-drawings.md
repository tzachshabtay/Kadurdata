# ציור עצמאי לכתבה

התחילו משאלה שאפשר להסביר בעין. החליטו מה המקום, הגודל, הצבע והמרחק מייצגים.
הסוכן כותב בתיקיית העבודה קוד חד פעמי עם פריסה משלו לפי הסיפור והנתונים.
אין צורך להוסיף סוג גרפיקה, רכיב באתר או אפשרות בתפריט.
אפשר לצייר כמה איורים בכתבה, ולכל אחד מזהה עצמאי.

בדקו שאפשר לקרוא את ההשוואה בלי ללמוד ביטויים שהמצאתם או לפענח מקרא.
הצמידו שמות ויחידות לנתונים. הציגו מאורעות רק אם הסדר ביניהם ידוע.
אם עובדה כבר ברורה במשפט אחד, אין סיבה לחזור עליה בציור.

Save a one-off module next to source.json. Read the data with Node. Write geometry into
analysisPlan.graphics before review. Import prepareDrawing from scripts/content_drawings.mjs.
Only the resulting data is shipped. Never include a script, DOM, URL or raw HTML in a drawing.

    const spec = prepareDrawing(source, {
      type: "drawing", id: "finish", titleHe, subtitleHe, placementInsightId, evidenceIds,
      metricCodes: [], focusPlayerId: "",
      drawing: {
        width: 480, height: 300, altHe, refs, marks, expandHe, detailsHe
      }
    });

Use an original coordinate system and any arrangement of SVG marks. Each mark is a tuple
[tag, attributes, optionalText]. Use text, path, polygon, polyline, rect, circle, line or ellipse.
Text is plain text. Example marks for a single point on a horizontal scale follow.

    const refs = ["shots/" + shot.eventId];
    const x = 32 + 392 * shot.xg;
    const marks = [
      ["line", {x1:32,y1:120,x2:424,y2:120,stroke:"#6e9185"}],
      ["circle", {cx:x,cy:120,r:9,fill:"#ffce72"}],
      ["text", {x,y:94,textAnchor:"middle",direction:"ltr",fontSize:18,fill:"#ffffff"},shot.xg.toFixed(2)]
    ];

Bind records with shots/<eventId>, players/<playerId>, timelineEvents/<id>,
teams/home/stats/<code> or evidence/<id>. Use a slash to select a nested property.
The digest detects changed input. Geometry and interpretation require a separate editorial check.
Confirm both scale and labels against the rows. Never imply sequence, field location or
causation from aggregates. Use a wide and a narrow viewport. Re-run the review packet,
the independent reading and the normal draft checks after any drawing changes.
