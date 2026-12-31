from PIL import Image,ImageDraw,ImageFont
F='/home/user/al-lahjah/video/public/fonts/LilitaOne-Regular.ttf'
CR=(255,244,214,255);GR=(120,240,90,255);DK=(22,10,40,255)
def card(lines,size):
    f=ImageFont.truetype(F,size);im=Image.new('RGBA',(1080,420));d=ImageDraw.Draw(im);y=40
    for ln in lines:
        w=sum(d.textlength(t,font=f) for t,c in ln);x=540-w/2
        for t,c in ln:d.text((x,y+7),t,font=f,fill=DK,stroke_width=11,stroke_fill=DK);x+=d.textlength(t,font=f)
        x=540-w/2
        for t,c in ln:d.text((x,y),t,font=f,fill=c,stroke_width=0);x+=d.textlength(t,font=f)
        y+=int(size*1.12)
    return im,y+30
def seq(name,lines,size,cy,n):
    c,h=card(lines,size);c=c.crop((0,0,1080,h))
    for i in range(n):
        s=min(1,[.55,.85,1.10,1.04,1.0][min(i,4)]) if i in(0,1) else [0,0,1.10,1.04,1.0][min(i,4)]
        a=min(1,(i+1)/2,(n-i)/5);k=c.resize((int(1080*s),int(h*s)),Image.LANCZOS)
        o=Image.new('RGBA',(1080,1920));o.alpha_composite(k.crop((max(0,(k.width-1080)//2),0,max(0,(k.width-1080)//2)+min(1080,k.width),k.height)),(max(0,(1080-k.width)//2),int(cy-k.height/2)))
        if a<1:o.putalpha(o.getchannel('A').point(lambda v:int(v*a)))
        o.save(f'ov/{name}{i:03d}.png')
seq('a',[[('FIND THE SECRET ',CR),('FROG',GR)]],92,620,60)
seq('b',[[('FOUND THE ',CR),('FROG?',GR)],[('COMMENT THE SECOND',CR)]],92,330,68)
