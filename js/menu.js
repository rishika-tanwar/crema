/* ==========================================================================
   Crema · menu.js
   Menu highlights on a cafe's page: a small drawing and a plain line about each dish.
     dishMenu.html(cafe)   the menu card
   The line says what the dish usually is, never how this cafe makes it.
   Styles are in css/drawer.css (Menu highlights).
   ========================================================================== */
const dishMenu = (() => {
  const steam = '<path class="l" d="M25 15c-3-3 2-5 0-9M35 15c-3-3 2-5 0-9"/>';
  const plate = '<ellipse class="m" cx="30" cy="42" rx="25" ry="9"/><ellipse class="s" cx="30" cy="41" rx="18" ry="5.5"/>';
  // Each drawing is 60 by 60. m milk, s sand, c caramel, b brown, g green, r rose, y gold, l line
  const ART = {
    cup: steam + '<path class="m" d="M13 21h33v13a14 14 0 0 1-14 14h-5a14 14 0 0 1-14-14Z"/><path class="o" d="M46 25h3a6 6 0 0 1 0 12h-4"/><ellipse class="b" cx="29.5" cy="22" rx="14" ry="3"/><path class="m" d="M12 51h36v3H12z"/>',
    chai: steam + '<path class="r" d="M16 20h28l-4 32a3 3 0 0 1-3 2H23a3 3 0 0 1-3-2Z"/><path class="c" d="M17.5 25h25l-.6 4H18Z"/><ellipse class="s" cx="30" cy="20.5" rx="14" ry="3"/>',
    iced: '<path class="l" d="M34 20 39 5h6"/><path class="m" d="M16 16h28l-4 37a2 2 0 0 1-2 2H22a2 2 0 0 1-2-2Z"/><path class="b" d="M17.5 26h25l-2.7 26H20.200Z"/><path class="s" d="m22 28 7-2 2 7-7 2ZM31 34l6-3 3 6-6 3Z"/>',
    shake: '<path class="l" d="M34 16 38 4h5"/><path class="s" d="M17 22h26l-4 31a2 2 0 0 1-2 2H23a2 2 0 0 1-2-2Z"/><path class="m" d="M15 22c0-5 5-5 6-8 4-4 13-4 17 0 1 3 7 3 7 8Z"/><circle class="r" cx="28" cy="10" r="3.5"/>',
    juice: '<path class="l" d="M33 18 37 6h6"/><path class="m" d="M16 16h28l-4 37a2 2 0 0 1-2 2H22a2 2 0 0 1-2-2Z"/><path class="y" d="M17.3 24h25.400l-3 28H20.300Z"/><circle class="g" cx="44" cy="17" r="8"/><circle class="m" cx="44" cy="17" r="5"/>',
    toast: plate + '<path class="c" d="M12 24c-3-8 5-11 18-11s21 3 18 11l-2 2v12a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2V26Z"/><path class="s" d="M17 24c-2-5 3-7 13-7s15 2 13 7l-2 1v10H19V25Z"/><path class="y" d="M25 23h10v7H25z"/>',
    sandwich: plate + '<path class="c" d="M8 37 30 12l22 25Z"/><path class="s" d="M14 34 30 16l16 18Z"/><path class="g" d="M7 36c4 4 7-1 11 2s8-2 12 0 8-2 12 0 7 1 11-2v4H7Z"/><path class="c" d="M8 40h44v5H8z"/>',
    croissant: plate + '<path class="c" d="M8 39c-2-14 8-25 22-25s24 11 22 25c-4 3-8 0-9-4-3-6-7-8-13-8s-10 2-13 8c-1 4-5 7-9 4Z"/><path class="l" d="m20 17 4 11M40 17l-4 11M11 26l8 6M49 26l-8 6"/>',
    cake: plate + '<path class="c" d="M10 26 40 13l10 10v18H10Z"/><path class="m" d="M10 26 40 13l10 10v4H10ZM10 33h40v3H10z"/><circle class="r" cx="37" cy="13" r="4"/>',
    brownie: plate + '<path class="b" d="m10 28 20-9 20 9v11l-20 6-20-6Z"/><path class="c" d="m10 28 20-9 20 9-20 7Z"/><path class="m" d="M22 25c0-8 15-8 15 0 0 3 3 5-1 6-4 0-4-2-7-1-4 2-8-1-7-5Z"/>',
    burrata: plate + '<path class="g" d="M9 36c2-8 9-7 14-4-3 6-9 8-14 4ZM51 36c-2-8-9-7-14-4 3 6 9 8 14 4Z"/><path class="m" d="M17 32c0-9 6-12 10-14-2-4 8-4 6 0 4 2 10 5 10 14 0 10-26 10-26 0Z"/><path class="o t" d="M27 18c2 2 4 2 6 0"/><circle class="r" cx="15" cy="41" r="4.5"/><circle class="r" cx="45" cy="41" r="4.5"/><circle class="r" cx="38" cy="44" r="3.5"/>',
    tiramisu: plate + '<path class="s" d="M12 20h36v22H12z"/><path class="c" d="M12 25h36v5H12zM12 35h36v5H12z"/><path class="b" d="M11 15h38v6H11z"/><path class="m" d="M24 14c0-6 12-6 12 0Z"/>',
    pudding: '<path class="m" d="M13 24h34c0 12-7 17-14 18v7h8v4H19v-4h8v-7c-7-1-14-6-14-18Z"/><path class="b" d="M16.5 28h27c-2 7-7 10-13.5 10s-11.5-3-13.5-10Z"/><path class="s" d="M16 24c0-6 6-6 8-9 3-3 9-3 12 0 2 3 8 3 8 9Z"/><circle class="r" cx="30" cy="11" r="3"/>',
    icecream: '<path class="c" d="m18 27 12 28 12-28Z"/><path class="l" d="m22 36 11 11M38 36 27 47"/><circle class="s" cx="22" cy="21" r="9"/><circle class="r" cx="38" cy="21" r="9"/><circle class="m" cx="30" cy="13" r="9"/>',
    waffle: plate + '<rect class="c" x="12" y="16" width="36" height="24" rx="6"/><path class="l" d="M21 16v24M30 16v24M39 16v24M12 24h36M12 32h36"/><path class="m" d="M22 20c0-6 16-6 16 0 0 4-3 3-4 7-1 3-4 1-5-2-2-1-7 0-7-5Z"/>',
    pancakes: plate + '<path class="c" d="M11 33c0-4 38-4 38 0v5c0 4-38 4-38 0Z"/><path class="s" d="M12 26c0-4 36-4 36 0v5c0 4-36 4-36 0Z"/><path class="c" d="M13 19c0-5 34-5 34 0v5c0 4-34 4-34 0Z"/><path class="b" d="M20 18c4-3 18-3 22 0l1 9c-2 2-3-1-3-4-6 2-12 1-15 0l-1 9c-2 1-3-1-3-3Z"/><path class="y" d="M26 13h9v5h-9z"/>',
    pizza: '<path class="c" d="M7 18C20 8 40 8 53 18l-4 6C38 17 22 17 11 24Z"/><path class="y" d="M11 24c11-7 27-7 38 0L30 55Z"/><circle class="r" cx="25" cy="28" r="4"/><circle class="r" cx="36" cy="30" r="4"/><circle class="r" cx="30" cy="41" r="3.5"/><path class="g" d="m31 22 5-1-3 4ZM24 36l4 1-3 3Z"/>',
    pasta: '<path class="y" d="M12 30c0-12 10-17 18-17s18 5 18 17Z"/><path class="l" d="M17 29c1-9 8-12 13-12M24 29c0-6 6-9 11-9M31 29c0-4 5-6 10-5"/><path class="g" d="m27 12 6-5 1 7Z"/><path class="m" d="M7 29h46c0 13-9 20-17 21v3H24v-3C16 49 7 42 7 29Z"/>',
    burger: '<path class="c" d="M9 25c0-10 9-15 21-15s21 5 21 15Z"/><path class="g" d="M7 27c5 5 7-1 12 2s7-1 11 0 7-2 11 0 7 2 12-2v5H7Z"/><path class="b" d="M9 33h42v7H9z"/><path class="y" d="M9 33h42l-9 6-6-5Z"/><path class="c" d="M9 41h42c0 7-3 9-8 9H17c-5 0-8-2-8-9Z"/><path class="l" d="M22 17h2M30 15h2M37 18h2"/>',
    fries: '<path class="y" d="M17 30 14 10h5l3 18V8h5v20l2-21h5l-1 21 4-18h5l-4 20Z"/><path class="r" d="M12 26c10 6 26 6 36 0l-5 27a2 2 0 0 1-2 2H19a2 2 0 0 1-2-2Z"/>',
    bowl: '<path class="g" d="M10 29c0-9 8-6 10-11 4-6 10 0 13-3 6-3 8 4 11 6 5 2 6 4 6 8Z"/><circle class="r" cx="24" cy="24" r="4.5"/><circle class="y" cx="37" cy="25" r="5"/><path class="m" d="M7 29h46c0 13-9 20-17 21v3H24v-3C16 49 7 42 7 29Z"/>',
    soup: '<path class="l" d="M24 19c-3-3 2-6 0-10M34 19c-3-3 2-6 0-10"/><ellipse class="m" cx="30" cy="29" rx="23" ry="6"/><ellipse class="c" cx="30" cy="29" rx="18" ry="4"/><path class="m" d="M7 30h46c0 12-9 19-17 20v3H24v-3C16 49 7 42 7 30Z"/><path class="g" d="m27 27 5 1-4 2Z"/>',
    thali: '<circle class="s" cx="30" cy="31" r="25"/><circle class="m" cx="30" cy="31" r="21"/><circle class="c" cx="21" cy="22" r="6.5"/><circle class="g" cx="38" cy="21" r="6.5"/><circle class="r" cx="43" cy="35" r="6"/><path class="y" d="M14 36c0-7 16-8 18 0 1 8-17 10-18 0Z"/>',
    dosa: plate + '<path class="c" d="M5 33 47 14c7-1 8 8 3 11L12 41c-5 1-9-4-7-8Z"/><path class="s" d="M47 14c7-1 8 8 3 11-4 0-6-8-3-11Z"/><path class="l" d="m17 32 9-4M31 26l9-4"/><circle class="m" cx="44" cy="39" r="6"/><circle class="g" cx="44" cy="39" r="3.5"/>',
    idli: plate + '<ellipse class="m" cx="20" cy="33" rx="12" ry="7"/><ellipse class="m" cx="36" cy="28" rx="12" ry="7"/><path class="c" d="M38 37h15c0 6-3 9-7.5 9S38 43 38 37Z"/><path class="g" d="m43 36 4-3 2 3Z"/>',
    snack: plate + '<circle class="c" cx="20" cy="31" r="9"/><circle class="c" cx="39" cy="31" r="9"/><circle class="c" cx="30" cy="20" r="9"/><path class="g" d="m28 11 5-5 1 6Z"/><path class="l" d="M17 29h2M22 33h1M37 30h2M41 34h1M28 19h2M32 23h1"/>',
    momo: plate + '<path class="m" d="M9 36c0-10 6-12 11-17 5 5 11 7 11 17Z"/><path class="m" d="M29 36c0-10 6-12 11-17 5 5 11 7 11 17Z"/><path class="o t" d="M20 20v9M15 26l-1 7M25 26l1 7M40 20v9M35 26l-1 7M45 26l1 7"/>',
    grill: plate + '<path class="l" d="M6 40 54 14"/><path class="r" d="m13 29 8-5 5 9-8 4Z"/><path class="g" d="m24 23 5-3 5 9-5 3Z"/><path class="c" d="m32 19 9-5 5 9-9 5Z"/>',
    fish: plate + '<path class="c" d="M7 30c8-13 25-14 35-4l11-7c-3 8-3 13 0 20l-11-6C32 43 15 42 7 30Z"/><circle class="b" cx="17" cy="28" r="1.8"/><path class="l" d="M25 23c3 4 3 9 0 13M33 24c2 4 2 7 0 10"/>',
    egg: plate + '<path class="m" d="M10 30c-1-9 8-9 13-14 7-6 14 1 19 4 9 4 10 13 3 17-6 4-12 1-19 3-8 1-15-2-16-10Z"/><circle class="y" cx="29" cy="28" r="7.5"/>',
    cookie: '<circle class="c" cx="25" cy="33" r="19"/><circle class="s" cx="42" cy="20" r="13"/><path class="b" d="M17 27h5v4h-5zM28 35h5v4h-5zM18 40h4v4h-4zM30 24h4v4h-4zM39 14h4v4h-4zM46 22h4v4h-4z"/>',
    pots: '<path class="m" d="M12 30c0-9 8-13 17-13s17 4 17 13-7 20-17 20-17-11-17-20Z"/><path class="o" d="M46 27h4a5 5 0 0 1-2 10h-3"/><path class="m" d="m13 29-8-6-2 3 10 11Z"/><path class="g" d="M22 17c1-6 13-6 14 0Z"/><path class="g" d="M23 36c0-8 7-9 13-9 0 8-5 12-13 9Z"/>',
    glass: '<path class="m" d="M17 8h26c2 14-3 23-10 25v15h8v5H19v-5h8V33C20 31 15 22 17 8Z"/><path class="r" d="M18.5 18h23c-1 6-5 11-11.5 11s-10.5-5-11.5-11Z"/>',
    plates: plate + '<path class="c" d="M12 36c0-11 8-17 18-17s18 6 18 17Z"/><circle class="b" cx="30" cy="16" r="3"/><path class="l" d="M19 31c1-4 4-6 8-7"/>'
  };
  // First match wins, so the particular ones come before the general ones
  const KNOWN = [
    [/karaoke/i, "glass", "Not a dish, but a good reason to stay"],
    [/chocolate fondue/i, "pudding", "Warm chocolate for dipping"],
    [/chocolate pizza/i, "pizza", "A warm, sweet slice"],
    [/shepherd/i, "soup", "Minced meat under mashed potato"],
    [/moussaka/i, "soup", "Baked aubergine under a creamy top"],
    [/adai/i, "dosa", "Lentil crepe with coconut vegetables"],
    [/laphing/i, "soup", "Slippery noodles, cold and spicy"],
    [/tacos/i, "sandwich", "Folded, saucy and eaten by hand"],
    [/sausage pao/i, "sandwich", "Spicy pork sausage in soft bread"],
    [/cheese plate/i, "plates", "A few good cheeses to share"],
    [/^kulhad chai|kull?ad masala chai/i, "chai", "Milky spiced tea in a clay cup"],
    [/irani chai/i, "chai", "Strong, creamy tea, slow-brewed"],
    [/masala chai|^chai$/i, "chai", "Milky tea with warm spices"],
    [/kahwa/i, "chai", "Green tea with saffron and spices"],
    [/kulhad coffee/i, "chai", "Hot milky coffee in a clay cup"],
    [/\blassi\b/i, "shake", "Sweet, thick churned curd"],
    [/iced tea/i, "juice", "Cold tea, usually with lemon"],
    [/bubble tea/i, "iced", "Cold tea with chewy pearls"],
    [/lemon tea/i, "pots", "Black tea with fresh lemon"],
    [/rose lemonade|mojito|mocktail/i, "juice", "Cool and fruity, no alcohol"],
    [/juice|smoothie/i, "juice", "Fresh fruit, served cold"],
    [/matcha/i, "cup", "Powdered green tea, whisked smooth"],
    [/toast|sourdough|bun maska|brun maska|bun makhan|maska bun|^bun$/i, "toast", t => /maska|makhan/i.test(t) ? "Soft bun, plenty of butter" : /avocado/i.test(t) ? "Creamy avocado on crisp bread" : /cheese/i.test(t) ? "Melted cheese on hot toast" : "Crisp outside, soft inside"],
    [/\btea\b|infusion/i, "pots", "A pot to take your time over"],
    [/cold brew tonic|espresso tonic/i, "iced", "Coffee over ice with tonic"],
    [/cold brew/i, "iced", "Steeped slowly, smooth and cold"],
    [/cold coffee|iced (coffee|latte)|frappe|vietnamese/i, "iced", "Chilled coffee for a warm day"],
    [/irish coffee/i, "cup", "Coffee with whiskey and cream"],
    [/hot chocolate/i, "cup", "Warm, thick and chocolatey"],
    [/filter (coffee|kaapi)/i, "chai", "South Indian coffee, frothy and strong"],
    [/pour over/i, "cup", "Black coffee, brewed by hand"],
    [/espresso/i, "cup", "A small, strong shot"],
    [/cortado|flat white|\blatte\b|cappuccino|au lait/i, "cup", "Espresso with steamed milk"],
    [/^mocha$/i, "cup", "Espresso, milk and chocolate"],
    [/affogato/i, "pudding", "Ice cream with hot espresso poured over"],
    [/coffee|bean-to-bar/i, t => /bar/i.test(t) ? "brownie" : "cup", t => /bar/i.test(t) ? "Chocolate made from the bean" : "Freshly brewed, the way you like it"],
    [/shake/i, "shake", "Thick, cold and sweet"],
    [/tiramisu/i, "tiramisu", "Coffee-soaked layers and soft cream"],
    [/burrata/i, "burrata", "Soft cheese with a creamy middle"],
    [/cheesecake/i, "cake", "Creamy filling on a biscuit base"],
    [/pancake/i, "pancakes", "A soft, warm stack"],
    [/waffle/i, "waffle", "Crisp squares, made for toppings"],
    [/brownie|fondue|^chocolates?$|truffle$/i, "brownie", "Rich, dark and chocolatey"],
    [/mousse|custard|pudding|bhapa doi/i, "pudding", "Soft, sweet and eaten slowly"],
    [/ice cream|gelato|sundae/i, "icecream", "Cold scoops, pick your flavour"],
    [/cutlet|croquette/i, "snack", "Crumbed, fried and golden"],
    [/cookie|biscuit|macaron|shrewsbury|dil khush|donut/i, "cookie", "A little something with your cup"],
    [/croissant|cronut|kouign|puff|patty|pastries|pastry|bakes|eclair/i, "croissant", "Flaky, golden and best warm"],
    [/banana bread/i, "cake", "Moist, lightly sweet loaf"],
    [/pie|tart|cake|entremet|bebinca|baba|rum ball|dessert/i, "cake", "A slice to share, or not"],
    [/garlic bread/i, "toast", "Buttery, garlicky and warm"],
    [/pizza/i, "pizza", t => /wood|thin/i.test(t) ? "Thin, blistered and cheesy" : /margherita/i.test(t) ? "Tomato, mozzarella and basil" : "Hot, cheesy and good to share"],
    [/pasta|penne|spaghetti|lasagne|carbonara|risotto|italian/i, "pasta", t => /pesto/i.test(t) ? "Pasta in basil and nut sauce" : /alfredo|carbonara/i.test(t) ? "Pasta in a creamy sauce" : /arrabbiata/i.test(t) ? "Pasta in a spicy tomato sauce" : "A warm, filling bowl"],
    [/burg/i, "burger", "Stacked high in a soft bun"],
    [/fries|wedges|chilli potato/i, "fries", "Hot, crisp and salty"],
    [/fish and chips/i, "fish", "Battered fish with chunky fries"],
    [/fish|prawn|trout|seafood|bhetki/i, t => /sandwich/i.test(t) ? "sandwich" : "fish", "From the water, cooked with care"],
    [/momo/i, "momo", "Steamed dumplings with a hot dip"],
    [/dosa/i, "dosa", "Crisp rice crepe with chutneys"],
    [/idli|pongal|south indian/i, "idli", "South Indian comfort, with sambar"],
    [/crepe|crêpe|galette/i, "dosa", "Thin, folded and filled"],
    [/thukpa|soup|noodle|laphing|maggi/i, "soup", t => /maggi/i.test(t) ? "Masala noodles in a hot bowl" : "A warm bowl of noodles or broth"],
    [/thali|dal baati|full meals|north indian|buffet/i, "thali", "A full plate with many small dishes"],
    [/laal maas/i, "soup", "Rajasthani mutton in fiery red gravy"],
    [/curry|xacuti|recheado|pulao|keema|kheema|chole|bhaji pav|puri bhaji|paratha/i, "soup", "Spiced, homely and filling"],
    [/kachori|bajji|vada|pakora|falafel|manchurian|chaat|handvo|khamani|jalebi|snack|brain chop|cigar|mushroom|duplex/i, t => /jalebi/i.test(t) ? "cookie" : "snack", t => /jalebi/i.test(t) ? "Crisp spirals in sugar syrup" : /mawa/i.test(t) ? "Fried pastry with a sweet filling" : /kachori/i.test(t) ? "Fried pastry with a spiced filling" : "Small, hot and moreish"],
    [/tikka|kebab|grill(s|ed)?$|sizzler|sausage|steak|souvlaki|shawarma|pork/i, "grill", "Smoky, straight off the heat"],
    [/sandwich|quiche|wrap|burrito|taco/i, t => /quiche/i.test(t) ? "cake" : "sandwich", t => /quiche/i.test(t) ? "Savoury tart with egg and cheese" : /grilled/i.test(t) ? "Toasted until the cheese melts" : "Easy to eat, easy to love"],
    [/egg|omelette|shakshuka|breakfast|brunch/i, "egg", t => /shakshuka/i.test(t) ? "Eggs cooked in spiced tomato" : /benedict/i.test(t) ? "Poached eggs, buttery sauce" : "Good at any hour"],
    [/bowl|salad|hummus|mezze|vegan|organic|mediterranean|middle eastern|lebanese|greek/i, "bowl", "Fresh, colourful and light"],
    [/nachos/i, "fries", "Crunchy, loaded and to share"],
    [/wine|beer/i, "glass", "For a slow evening"]
  ];
  const say = (v, name) => (typeof v === "function" ? v(name) : v);
  function about(name) {
    const hit = KNOWN.find(k => k[0].test(name));
    return hit ? { art: say(hit[1], name), line: say(hit[2], name) } : { art: "plates", line: "Ask what’s good today" };
  }

  function html(c) {
    if (!c.dishes.length) return "";
    const price = PRICE_PP[c.price];
    return `<section class="dm"><h3>Menu highlights</h3>
      <ul class="dm-list">${c.dishes.map((d, i) => {
        const { art, line } = about(d);
        return `<li style="--i:${i}"><span class="dm-art t${i % 3}"><svg viewBox="0 0 60 60" aria-hidden="true">${ART[art]}</svg></span><div><b>${esc(d)}</b><span>${line}</span></div></li>`;
      }).join("")}</ul>
      ${price ? `<p class="dm-foot">Around ${price} per person</p>` : ""}</section>`;
  }
  return { html, about };
})();
