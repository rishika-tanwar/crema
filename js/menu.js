/* ==========================================================================
   Crema · menu.js
   Menu highlights on a cafe's page: a printed-style menu, each dish with a line about it below.
     dishMenu.html(cafe)   the menu card
   The line says what the dish usually is, never how this cafe makes it.
   Styles are in css/drawer.css (Menu highlights).
   ========================================================================== */
const dishMenu = (() => {
  // First match wins, so the particular ones come before the general ones
  const KNOWN = [
    [/karaoke/i, "Not a dish, but a very good reason to stay late"],
    [/chocolate fondue/i, "Warm melted chocolate with things to dip in it"],
    [/chocolate pizza/i, "A warm, sweet slice for the end of the meal"],
    [/shepherd/i, "Minced meat baked under soft mashed potato"],
    [/moussaka/i, "Layers of baked aubergine under a creamy top"],
    [/adai/i, "A crisp lentil crepe with coconut vegetables"],
    [/laphing/i, "Cold, slippery noodles in a spicy dressing"],
    [/tacos/i, "Folded, saucy and best eaten with your hands"],
    [/sausage pao/i, "Spicy pork sausage tucked into soft bread"],
    [/cheese plate/i, "A few good cheeses to share around the table"],
    [/^kulhad chai|kull?ad masala chai/i, "Milky, spiced tea served in a clay cup"],
    [/irani chai/i, "Strong, creamy tea that is brewed slowly"],
    [/masala chai|^chai$/i, "Milky tea simmered with warm spices"],
    [/kahwa/i, "Green tea with saffron and gentle spices"],
    [/kulhad coffee/i, "Hot, milky coffee served in a clay cup"],
    [/\blassi\b/i, "Thick churned curd, cold and refreshing"],
    [/iced tea/i, "Cold tea over ice, usually with lemon"],
    [/bubble tea/i, "Cold tea with chewy pearls at the bottom"],
    [/lemon tea/i, "Light black tea with a squeeze of fresh lemon"],
    [/rose lemonade|mojito|mocktail/i, "A cool, fruity drink with no alcohol"],
    [/juice|smoothie/i, "Fresh fruit, blended or pressed and served cold"],
    [/matcha/i, "Powdered green tea, whisked until smooth"],
    [/toast|sourdough|bun maska|brun maska|bun makhan|maska bun|^bun$/i, t => /maska|makhan/i.test(t) ? "A soft bun with plenty of butter" : /avocado/i.test(t) ? "Creamy avocado spread over crisp bread" : /cheese/i.test(t) ? "Hot toast covered in melted cheese" : "Crisp on the outside and soft in the middle"],
    [/\btea\b|infusion/i, "A warm pot to take your time over"],
    [/cold brew tonic|espresso tonic/i, "Coffee over ice with fizzy tonic water"],
    [/cold brew/i, "Steeped slowly for a smooth, cold cup"],
    [/cold coffee|iced (coffee|latte)|frappe|vietnamese/i, "Chilled, creamy coffee for a warm day"],
    [/irish coffee/i, "Hot coffee with whiskey and a layer of cream"],
    [/hot chocolate/i, "A thick, warm cup of melted chocolate"],
    [/filter (coffee|kaapi)/i, "Strong, frothy South Indian coffee with hot milk"],
    [/pour over/i, "Black coffee, brewed slowly by hand"],
    [/espresso/i, "A small, strong shot of coffee"],
    [/cortado|flat white|\blatte\b|cappuccino|au lait/i, "Espresso with smooth, steamed milk"],
    [/^mocha$/i, "Espresso and steamed milk with chocolate"],
    [/affogato/i, "Ice cream with hot espresso poured over it"],
    [/coffee|bean-to-bar/i, t => /bar/i.test(t) ? "Chocolate made all the way from the bean" : "Freshly brewed, just the way you like it"],
    [/shake/i, "Thick, cold and sweet, down to the last sip"],
    [/tiramisu/i, "Coffee-soaked layers with soft, light cream"],
    [/burrata/i, "Soft, fresh cheese with a creamy middle"],
    [/cheesecake/i, "Smooth, creamy cheesecake on a crumbly biscuit base"],
    [/pancake/i, "A soft, warm stack with something sweet on top"],
    [/waffle/i, "Crisp golden squares, made to hold the toppings"],
    [/brownie|fondue|^chocolates?$|truffle$/i, "Rich, dark and full of chocolate"],
    [/mousse|custard|pudding|bhapa doi/i, "Soft, sweet and best eaten slowly"],
    [/ice cream|gelato|sundae/i, "Cold, creamy scoops in the flavour you like"],
    [/cutlet|croquette/i, "Crumbed and fried until golden"],
    [/cookie|biscuit|macaron|shrewsbury|dil khush|donut/i, "A little something sweet to go with your cup"],
    [/croissant|cronut|kouign|puff|patty|pastries|pastry|bakes|eclair/i, "Golden, flaky pastry that is best eaten warm"],
    [/banana bread/i, "A soft, lightly sweet slice, lovely with coffee"],
    [/carrot cake/i, "Soft, gently spiced cake, often with cream cheese"],
    [/red velvet/i, "Soft red cake with a light cream cheese frosting"],
    [/chocolate (truffle )?cake/i, "Dark, soft chocolate cake, layer after layer"],
    [/plum cake/i, "Dense fruit cake with warm spices"],
    [/lemon|orange/i, "Bright, tangy and only just sweet"],
    [/apple pie/i, "Warm spiced apples under a golden crust"],
    [/banoffee/i, "Banana, toffee and cream on a biscuit base"],
    [/mawa cake/i, "Rich milky cake with a hint of cardamom"],
    [/bebinca/i, "Goan layered cake made with coconut milk"],
    [/pie|tart|cake|entremet|bebinca|baba|rum ball|dessert/i, "A slice to share, or to keep for yourself"],
    [/garlic bread/i, "Warm bread with plenty of butter and garlic"],
    [/pizza/i, t => /wood|thin/i.test(t) ? "A thin, blistered crust with melted cheese" : /margherita/i.test(t) ? "The classic, with tomato, mozzarella and basil" : "Hot, cheesy and just right for sharing"],
    [/pasta|penne|spaghetti|lasagne|carbonara|risotto|italian/i, t => /pesto/i.test(t) ? "Pasta in a fresh basil and nut sauce" : /alfredo|carbonara/i.test(t) ? "Pasta in a smooth, creamy sauce" : /arrabbiata/i.test(t) ? "Pasta in a spicy tomato and garlic sauce" : "A warm and filling Italian plate"],
    [/burg/i, "Stacked high in a soft, toasted bun"],
    [/fries|wedges|chilli potato/i, "Hot, crisp and easy to finish"],
    [/fish and chips/i, "Crisp battered fish with chunky fries"],
    [/fish|prawn|trout|seafood|bhetki/i, "A seafood favourite for the table"],
    [/momo/i, "Soft dumplings with a hot, spicy dip"],
    [/dosa/i, "A crisp rice crepe with chutneys and sambar"],
    [/idli|pongal|south indian/i, "South Indian comfort food, soft and warm"],
    [/crepe|crêpe|galette/i, "A thin pancake, folded around a filling"],
    [/thukpa|soup|noodle|laphing|maggi/i, t => /maggi/i.test(t) ? "A hot bowl of masala noodles" : "A warm bowl for a slow afternoon"],
    [/thali|dal baati|full meals|north indian|buffet/i, "A full meal with many small dishes to try"],
    [/laal maas/i, "Rajasthani mutton in a fiery red gravy"],
    [/curry|xacuti|recheado|pulao|keema|kheema|chole|bhaji pav|puri bhaji|paratha/i, "Spiced, homely and very filling"],
    [/kachori|bajji|vada|pakora|falafel|manchurian|chaat|handvo|khamani|jalebi|snack|brain chop|cigar|mushroom|duplex/i, t => /jalebi/i.test(t) ? "Crisp spirals soaked in sugar syrup" : /mawa/i.test(t) ? "Crisp fried pastry with a sweet filling" : /kachori/i.test(t) ? "Crisp fried pastry with a spiced filling" : "Small, hot bites that are hard to stop eating"],
    [/tikka|kebab|grill(s|ed)?$|sizzler|sausage|steak|souvlaki|shawarma|pork/i, "Smoky, juicy and straight off the heat"],
    [/sandwich|quiche|wrap|burrito|taco/i, t => /quiche/i.test(t) ? "A savoury tart filled with egg and cheese" : /grilled/i.test(t) ? "Toasted until it is golden and crisp" : "Fresh fillings, easy to eat between sips"],
    [/egg|omelette|shakshuka|breakfast|brunch/i, t => /shakshuka/i.test(t) ? "Eggs cooked in a spiced tomato sauce" : /benedict/i.test(t) ? "Poached eggs under a smooth, buttery sauce" : "A good breakfast, whatever the time"],
    [/bowl|salad|hummus|mezze|vegan|organic|mediterranean|middle eastern|lebanese|greek/i, "Fresh, colourful and light"],
    [/nachos/i, "Crunchy, loaded and made for sharing"],
    [/wine|beer/i, "Something to sip on a slow evening"]
  ];
  const say = (v, name) => (typeof v === "function" ? v(name) : v);
  function about(name) {
    const hit = KNOWN.find(k => k[0].test(name));
    return hit ? say(hit[1], name) : "There is more than one, so ask what’s good today";
  }

  function html(c) {
    if (!c.dishes.length) return "";
    const price = PRICE_PP[c.price];
    return `<section class="dm"><h3>Menu highlights</h3>
      <div class="dm-card"><ul>${c.dishes.map((d, i) =>
        `<li style="--i:${i}"><b>${esc(d)}</b><span>${about(d)}</span></li>`
      ).join("")}</ul>
      ${price ? `<p>Around ${price} per person</p>` : ""}</div></section>`;
  }
  return { html, about };
})();
