import re,html,json
T={
'book12':["Who Finished the Adobo","The Empty Container","A Suspicious Morning Robe","The Culinary Planning Station","Morticia on the Windowsill","Recipes From Tita Lorna","Two Elegant Arrivals","Reinforcements and Spices","Kitchen Stations","A Lesson in Adobo","The Pork Belly Commander","Frikadeller Success","The Purple Dessert Station","Percussion by Vegetables","The Official Inspection","Spring Rolls Refuse to Close","The Spring Roll Heist","Ryan Checks the Stations","A Cloud of Powdered Sugar","Morticia Survives","The Adobo Verdict","Tiny Gothic Skulls","Ambitious Pancake Flipping","Protective Equipment","An Unexpectedly Impressive Meal","The Grand Dining Table","Excellent Marks","Craig's Contribution","The Hot Sauce Investigation","A Photograph for Lorna","Cleanup Duty","Farewells in the Winter Dark","Return to the Throne"],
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
