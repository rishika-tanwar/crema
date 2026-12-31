/* ==========================================================================
   Crema · menu.js
   Menu highlights on a cafe's page: a printed-style menu, one dish to a line.
     dishMenu.html(cafe)   the menu card
   The line says what the dish usually is, never how this cafe makes it.
   Styles are in css/drawer.css (Menu highlights).
   ========================================================================== */
const dishMenu = (() => {
  // First match wins, so the particular ones come before the general ones
  const KNOWN = [
    [/karaoke/i, "Not a dish, but a good reason to stay"],
    [/chocolate fondue/i, "Warm chocolate for dipping"],
    [/chocolate pizza/i, "A warm, sweet slice"],
    [/shepherd/i, "Minced meat under mashed potato"],
    [/moussaka/i, "Baked aubergine under a creamy top"],
    [/adai/i, "Lentil crepe with coconut vegetables"],
    [/laphing/i, "Slippery noodles, cold and spicy"],
    [/tacos/i, "Folded, saucy and eaten by hand"],
    [/sausage pao/i, "Spicy pork sausage in soft bread"],
    [/cheese plate/i, "A few good cheeses to share"],
    [/^kulhad chai|kull?ad masala chai/i, "Milky spiced tea in a clay cup"],
    [/irani chai/i, "Strong, creamy tea, slow-brewed"],
    [/masala chai|^chai$/i, "Milky tea with warm spices"],
    [/kahwa/i, "Green tea with saffron and spices"],
    [/kulhad coffee/i, "Hot milky coffee in a clay cup"],
    [/\blassi\b/i, "Sweet, thick churned curd"],
    [/iced tea/i, "Cold tea, usually with lemon"],
    [/bubble tea/i, "Cold tea with chewy pearls"],
    [/lemon tea/i, "Black tea with fresh lemon"],
    [/rose lemonade|mojito|mocktail/i, "Cool and fruity, no alcohol"],
    [/juice|smoothie/i, "Fresh fruit, served cold"],
    [/matcha/i, "Powdered green tea, whisked smooth"],
    [/toast|sourdough|bun maska|brun maska|bun makhan|maska bun|^bun$/i, t => /maska|makhan/i.test(t) ? "Soft bun, plenty of butter" : /avocado/i.test(t) ? "Creamy avocado on crisp bread" : /cheese/i.test(t) ? "Melted cheese on hot toast" : "Crisp outside, soft inside"],
    [/\btea\b|infusion/i, "A pot to take your time over"],
    [/cold brew tonic|espresso tonic/i, "Coffee over ice with tonic"],
    [/cold brew/i, "Steeped slowly, smooth and cold"],
    [/cold coffee|iced (coffee|latte)|frappe|vietnamese/i, "Chilled coffee for a warm day"],
    [/irish coffee/i, "Coffee with whiskey and cream"],
    [/hot chocolate/i, "Warm, thick and chocolatey"],
    [/filter (coffee|kaapi)/i, "South Indian coffee, frothy and strong"],
    [/pour over/i, "Black coffee, brewed by hand"],
    [/espresso/i, "A small, strong shot"],
    [/cortado|flat white|\blatte\b|cappuccino|au lait/i, "Espresso with steamed milk"],
    [/^mocha$/i, "Espresso, milk and chocolate"],
    [/affogato/i, "Ice cream with hot espresso poured over"],
    [/coffee|bean-to-bar/i, t => /bar/i.test(t) ? "Chocolate made from the bean" : "Freshly brewed, the way you like it"],
    [/shake/i, "Thick, cold and sweet"],
    [/tiramisu/i, "Coffee-soaked layers and soft cream"],
    [/burrata/i, "Soft cheese with a creamy middle"],
    [/cheesecake/i, "Creamy filling on a biscuit base"],
    [/pancake/i, "A soft, warm stack"],
    [/waffle/i, "Crisp squares, made for toppings"],
    [/brownie|fondue|^chocolates?$|truffle$/i, "Rich, dark and chocolatey"],
    [/mousse|custard|pudding|bhapa doi/i, "Soft, sweet and eaten slowly"],
    [/ice cream|gelato|sundae/i, "Cold scoops, pick your flavour"],
    [/cutlet|croquette/i, "Crumbed, fried and golden"],
    [/cookie|biscuit|macaron|shrewsbury|dil khush|donut/i, "A little something with your cup"],
    [/croissant|cronut|kouign|puff|patty|pastries|pastry|bakes|eclair/i, "Flaky, golden and best warm"],
    [/banana bread/i, "Moist, lightly sweet loaf"],
    [/pie|tart|cake|entremet|bebinca|baba|rum ball|dessert/i, "A slice to share, or not"],
    [/garlic bread/i, "Buttery, garlicky and warm"],
    [/pizza/i, t => /wood|thin/i.test(t) ? "Thin, blistered and cheesy" : /margherita/i.test(t) ? "Tomato, mozzarella and basil" : "Hot, cheesy and good to share"],
    [/pasta|penne|spaghetti|lasagne|carbonara|risotto|italian/i, t => /pesto/i.test(t) ? "Pasta in basil and nut sauce" : /alfredo|carbonara/i.test(t) ? "Pasta in a creamy sauce" : /arrabbiata/i.test(t) ? "Pasta in a spicy tomato sauce" : "A warm, filling bowl"],
    [/burg/i, "Stacked high in a soft bun"],
    [/fries|wedges|chilli potato/i, "Hot, crisp and salty"],
    [/fish and chips/i, "Battered fish with chunky fries"],
    [/fish|prawn|trout|seafood|bhetki/i, "From the water, cooked with care"],
    [/momo/i, "Steamed dumplings with a hot dip"],
    [/dosa/i, "Crisp rice crepe with chutneys"],
    [/idli|pongal|south indian/i, "South Indian comfort, with sambar"],
    [/crepe|crêpe|galette/i, "Thin, folded and filled"],
    [/thukpa|soup|noodle|laphing|maggi/i, t => /maggi/i.test(t) ? "Masala noodles in a hot bowl" : "A warm bowl of noodles or broth"],
    [/thali|dal baati|full meals|north indian|buffet/i, "A full plate with many small dishes"],
    [/laal maas/i, "Rajasthani mutton in fiery red gravy"],
    [/curry|xacuti|recheado|pulao|keema|kheema|chole|bhaji pav|puri bhaji|paratha/i, "Spiced, homely and filling"],
    [/kachori|bajji|vada|pakora|falafel|manchurian|chaat|handvo|khamani|jalebi|snack|brain chop|cigar|mushroom|duplex/i, t => /jalebi/i.test(t) ? "Crisp spirals in sugar syrup" : /mawa/i.test(t) ? "Fried pastry with a sweet filling" : /kachori/i.test(t) ? "Fried pastry with a spiced filling" : "Small, hot and moreish"],
    [/tikka|kebab|grill(s|ed)?$|sizzler|sausage|steak|souvlaki|shawarma|pork/i, "Smoky, straight off the heat"],
    [/sandwich|quiche|wrap|burrito|taco/i, t => /quiche/i.test(t) ? "Savoury tart with egg and cheese" : /grilled/i.test(t) ? "Toasted until the cheese melts" : "Easy to eat, easy to love"],
    [/egg|omelette|shakshuka|breakfast|brunch/i, t => /shakshuka/i.test(t) ? "Eggs cooked in spiced tomato" : /benedict/i.test(t) ? "Poached eggs, buttery sauce" : "Good at any hour"],
    [/bowl|salad|hummus|mezze|vegan|organic|mediterranean|middle eastern|lebanese|greek/i, "Fresh, colourful and light"],
    [/nachos/i, "Crunchy, loaded and to share"],
    [/wine|beer/i, "For a slow evening"]
  ];
  const say = (v, name) => (typeof v === "function" ? v(name) : v);
  function about(name) {
    const hit = KNOWN.find(k => k[0].test(name));
    return hit ? say(hit[1], name) : "Ask what’s good today";
  }

  function html(c) {
    if (!c.dishes.length) return "";
    const price = PRICE_PP[c.price];
    return `<section class="dm"><h3>Menu highlights</h3>
      <div class="dm-card"><ul>${c.dishes.map((d, i) =>
        `<li style="--i:${i}"><b>${esc(d)}</b><i aria-hidden="true"></i><span>${about(d)}</span></li>`
      ).join("")}</ul>
      ${price ? `<p>Around ${price} per person</p>` : ""}</div></section>`;
  }
  return { html, about };
})();
