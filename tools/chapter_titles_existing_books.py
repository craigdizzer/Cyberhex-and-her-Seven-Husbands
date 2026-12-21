import re,html,json
T={
'book1':["Allergic to Housework","A Gothic Feather Duster","Skull Coasters and Laundry Law","Hedge Clippers and Guitar Solos","Mop Percussion","Rugs, Riffs and Power Washers","A Foam Apocalypse","Burnt Toast and Silver Chalices"],
'book2':["A Very Dramatic Sniffle","Boil Faster, Cowardly Broth","Stage Fog Diagnosis","The Royal Verdict"],
'book3':["The Red Ping of Doom","Seven Husbands, Zero Hesitation","Latin for the Treetops","Fog, Sage and Black Lipstick","Duct Tape Engineering","The Forest Spirit Shrieks","Bat Wings and Blue Pulses","Mud, Pine Needles and Silver Links","Pork Belly Bites and Gl\u00f8gg"],
'book4':["The Humble Medieval Cabin","Victorian Servants in Disguise","Peasants Who Cook Too Well","Burlap Sacks and Gold Goblets","Tragic Footmen Limp In","A Cozy Little Cabin","Forgive the Help, Milord","The Accents Vanish","Midnight Alliance Rally","Polar Bears Versus Snow Leopards","The Mansion Is Real"],
'book5':["Coma's Hip-Hop Takeover","Riffs Turn Into Samples","Beat Drop at the Manor","That Is Not Your Sound","One Massive Breakdown","The Pocket Synthesiser","Metal Thunder Returns","Fetch My Treats"],
'book6':["The International Feast","Which Sauce Breaks First","A Matte-Black Audi","The Delivery Specialist","Three Rules, No Exceptions","Wings or Extraction","The Rival Courier","Package Secured","A Feast Across Borders","The Spice War","Sweet Surrender"],
'book7':["The Great Food Coma","Slumped on the Sofa","Groans by the Fireplace","Midnight Raid Alarms","Our Castle Is Under Siege","The Tactical Armrest","Heartburn Strikes Twice","Regret Tastes Like Tikka Masala","A Formal Complaint","Healing Troops With Greasy Hands","Haunted by a Bossche Bol","Silence at Sunfire Castle","Victory Before Sunrise","Collapse on the Parlour Floor"],
'book8':["The Coma Lifts","Pastel-Pink Streaks","The Finishing Touches","Descending the Staircase","A Celebratory Sniff","Pink Is My Trademark","Operation Cotton Candy","A Smug Art Critic","Chaos at the Marble Sinks","Drumsticks as Dye Brushes","Ivan's Pink Goatee","A Cotton Candy Album Cover","Matching Highlights","A Toast to Pink"],
'book9':["A Dramatic New Aesthetic","The Allies Return","Unsupervised for Twelve Hours","The Old Hollow Antique Market","Human Snowploughs","Silver Rings and Brass Astrolabes","The Forbidden Corner","A Bass Drop Too Far","Stuck in a Victorian iPad","Music Triggered It","Borrowed Guitars","The Mirror Spits Him Out","Paying the Dealer","A Nightcap After the Exorcism"],
'book10':["A Wellness Retreat for Warriors","Mandatory Spa Morning","Cucumber Eye Slices","Ruthless Fashion Judges","Scorecards and Pink Mud","The Olympic Judge","Five Minutes of Peace","A Fluffy Pink Robe","Edible Throwing Stars","Ricky Refuses to Budge","Rinse and Steam","The Gasp From the Bathroom","Parading in Satin Robes","Which Jacket Smells Best","A Golden Ten","Spa Day Concludes"],
'book12':["Who Finished the Adobo","The Empty Container","A Suspicious Morning Robe","The Culinary Planning Station","Morticia on the Windowsill","Recipes From Tita Lorna","Two Elegant Arrivals","Reinforcements and Spices","Kitchen Stations","A Lesson in Adobo","The Pork Belly Commander","Frikadeller Success","The Purple Dessert Station","Percussion by Vegetables","The Official Inspection","Spring Rolls Refuse to Close","The Spring Roll Heist","Ryan Checks the Stations","A Cloud of Powdered Sugar","Morticia Survives","The Adobo Verdict","Tiny Gothic Skulls","Ambitious Pancake Flipping","Protective Equipment","An Unexpectedly Impressive Meal","The Grand Dining Table","Excellent Marks","Craig's Contribution","The Hot Sauce Investigation","A Photograph for Lorna","Cleanup Duty","Farewells in the Winter Dark","Return to the Throne"],
'special1':["A Gift List and Royal Dread","The Pre-Shopping Sniff","Old Hollow in the Snow","The Gothic Apothecary","The Oddities Shop","Pink Straps and Silver Chains","Seven Bags Already","Rings and Truffles","Rum and Hot Sauce","Officially Unimpressed","A Metal Santa Claus","Hidden in the Library","Post-Blizzard Comfort"],
'special2':["Christmas Morning at the Manor","A Gown on the Staircase","Santa Hats and Eggnog","A Festive Sniff","Midnight Oud","The Crystal Skull Decanter","Obsidian Guitar Picks","A Pink Bass Strap","Rings and Truffle Boxes","Milder Than Regret","A Holiday Beat Drop","The Throne Extension","One Last Comfort Sniff","Heavy Metal Carols"],
'enchanted-winter':["A Perfect Winter Morning","The Silver Snow Globe","One Winter Wish Each","Thirteen Snowpeople","No Heated Rooms","Twig Arm, Carrot Kiss","The Slippery Garden Path","Commander of the Snow Kingdom","The Gentle Slalom","Outdoor Percussion","A Song for Everyone","The Silver Bell","Ordinary Again","Whose Nose Is This"],
}
def apply(path,titles):
    s=open(path,encoding='utf-8').read()
    assert '<h3 class="sec"' not in s
    it=iter(titles); n=0
    def rep(m):
        nonlocal n
        txt=m.group(2)
        if 'class="sr"' in txt[:0]: pass
        try: t=next(it)
        except StopIteration: return m.group(0)
        n+=1
        return m.group(1)+'<h3 class="sec">'+html.escape(t)+'</h3>'
    # all articles except the last (end card)
    arts=list(re.finditer(r'<article[^>]*>',s))
    out=s; 
    for k,m in reversed(list(enumerate(arts[:len(titles)]))):
        out=out[:m.end()]+'<h3 class="sec">'+html.escape(titles[k])+'</h3>'+out[m.end():]
    assert len(arts)==len(titles)+1,(path,len(arts),len(titles))
    open(path,'w',encoding='utf-8').write(out)
    return len(titles)
if __name__=='__main__':
    import sys
    base=sys.argv[1]
    tot=0
    for k,v in T.items(): tot+=apply(f'{base}/{k}.html',v)
    print('titles added',tot)
