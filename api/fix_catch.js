const fs = require('fs');
const path = require('path');

function replaceCatchInDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            replaceCatchInDir(fullPath);
        } else if (fullPath.endsWith('.ts')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let originalContent = content;

            // replace `catch (e: any)` with `catch (e: unknown)`
            // and `if (e.message)` or `e.message` with `(e instanceof Error ? e.message : 'Unknown error')`
            // But doing a regex for e.message is complex. 
            // Often it's `e.message`. Let's just do `catch (error: any)` and `catch (e: any)`
            content = content.replace(/catch \(([\w]+): any\)/g, "catch ($1: unknown)");
            
            if (content !== originalContent) {
                // If the file now has `catch (e: unknown)`, it might fail on `e.message`.
                // Let's replace `e.message` with `e instanceof Error ? e.message : String(e)`
                // We'll just do a global replace for the variable used in catch.
                // Wait, it's safer to just let typescript complain or fix it manually. Let's see what breaks.
                content = content.replace(/e\.message/g, "(e instanceof Error ? e.message : String(e))");
                content = content.replace(/error\.message/g, "(error instanceof Error ? error.message : String(error))");
                fs.writeFileSync(fullPath, content);
                console.log('Fixed', fullPath);
            }
        }
    }
}

replaceCatchInDir('src/presentation/controllers');
replaceCatchInDir('src/presentation/routes');
